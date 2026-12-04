<?php

namespace Tests\Feature;

use App\Models\Guest;
use App\Models\Role;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class GuestManagementTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        // Защита основной базы данных MySQL.
        $this->assertSame(
            'sqlite',
            config('database.default')
        );

        $this->assertSame(
            ':memory:',
            DB::connection()->getDatabaseName()
        );

        $this->artisan('migrate')->assertExitCode(0);

        $this->seed(RolePermissionSeeder::class);
    }

    private function loginAs(string $roleSlug): User
    {
        $user = User::factory()->create([
            'is_active' => true,
        ]);

        $role = Role::where('slug', $roleSlug)
            ->firstOrFail();

        $user->roles()->attach($role->id);

        $this->actingAs($user, 'web');

        return $user;
    }

    private function guestData(): array
    {
        return [
            'first_name' => 'Иван',
            'last_name' => 'Тестов',
            'email' => 'ivan@example.com',
            'phone' => '+70000000001',
            'document_type' => 'Удостоверение личности',
            'document_number' => 'TEST-000001',
            'preferences' => 'Номер для некурящих',
            'notes' => 'Тестовая служебная запись',
        ];
    }

    private function createGuest(): Guest
    {
        return Guest::create(
            $this->guestData()
        );
    }

    public function test_unauthenticated_access_is_denied(): void
    {
        $this->getJson('/api/v1/guests')
            ->assertUnauthorized();
    }

    public function test_guest_role_cannot_access_guest_directory(): void
    {
        $this->loginAs('guest');

        $this->getJson('/api/v1/guests')
            ->assertForbidden();

        $this->postJson(
            '/api/v1/guests',
            $this->guestData()
        )->assertForbidden();
    }

    public function test_manager_can_view_guest_without_sensitive_fields(): void
    {
        $this->loginAs('manager');

        $guest = $this->createGuest();

        $this->getJson(
            "/api/v1/guests/{$guest->id}"
        )
            ->assertOk()
            ->assertJsonPath('data.first_name', 'Иван')
            ->assertJsonPath('data.last_name', 'Тестов')
            ->assertJsonPath('data.email', 'ivan@example.com')
            ->assertJsonMissingPath('data.document_type')
            ->assertJsonMissingPath('data.document_number')
            ->assertJsonMissingPath('data.notes');
    }

    public function test_manager_cannot_modify_guests(): void
    {
        $this->loginAs('manager');

        $guest = $this->createGuest();

        $this->postJson(
            '/api/v1/guests',
            $this->guestData()
        )->assertForbidden();

        $this->patchJson(
            "/api/v1/guests/{$guest->id}",
            [
                'first_name' => 'Другое имя',
            ]
        )->assertForbidden();

        $this->deleteJson(
            "/api/v1/guests/{$guest->id}"
        )->assertForbidden();

        $this->assertDatabaseHas('guests', [
            'id' => $guest->id,
            'first_name' => 'Иван',
            'deleted_at' => null,
        ]);
    }

    public function test_receptionist_can_create_guest(): void
    {
        $this->loginAs('receptionist');

        $response = $this->postJson(
            '/api/v1/guests',
            $this->guestData()
        )
            ->assertCreated()
            ->assertJsonPath('data.first_name', 'Иван')
            ->assertJsonPath(
                'data.document_number',
                'TEST-000001'
            );

        $id = $response->json('data.id');

        $this->assertDatabaseHas('guests', [
            'id' => $id,
            'email' => 'ivan@example.com',
        ]);

        $raw = DB::table('guests')
            ->where('id', $id)
            ->first();

        $this->assertNotEmpty($raw->document_number);

        $this->assertNotSame(
            'TEST-000001',
            $raw->document_number
        );

        $this->assertNotSame(
            'Удостоверение личности',
            $raw->document_type
        );

        $this->assertNotSame(
            'Тестовая служебная запись',
            $raw->notes
        );

        $guest = Guest::findOrFail($id);

        $this->assertSame(
            'TEST-000001',
            $guest->document_number
        );

        $this->assertSame(
            'Тестовая служебная запись',
            $guest->notes
        );
    }

    public function test_sensitive_fields_are_hidden_in_guest_list(): void
    {
        $this->loginAs('super_admin');

        $this->createGuest();

        $this->getJson('/api/v1/guests')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonMissingPath('data.0.document_type')
            ->assertJsonMissingPath('data.0.document_number')
            ->assertJsonMissingPath('data.0.notes');
    }

    public function test_guest_can_be_updated(): void
    {
        $this->loginAs('receptionist');

        $guest = $this->createGuest();

        $this->patchJson(
            "/api/v1/guests/{$guest->id}",
            [
                'first_name' => 'Александр',
                'phone' => '+70000000002',
                'notes' => 'Обновлённая запись',
            ]
        )
            ->assertOk()
            ->assertJsonPath(
                'data.first_name',
                'Александр'
            )
            ->assertJsonPath(
                'data.phone',
                '+70000000002'
            )
            ->assertJsonPath(
                'data.notes',
                'Обновлённая запись'
            )
            ->assertJsonPath(
                'data.document_number',
                'TEST-000001'
            );

        $this->assertDatabaseHas('guests', [
            'id' => $guest->id,
            'first_name' => 'Александр',
            'phone' => '+70000000002',
        ]);
    }

    public function test_guest_validation(): void
    {
        $this->loginAs('super_admin');

        $this->postJson('/api/v1/guests', [
            'email' => 'invalid-email',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors([
                'first_name',
                'last_name',
                'email',
            ]);

        $guest = $this->createGuest();

        $this->patchJson(
            "/api/v1/guests/{$guest->id}",
            [
                'first_name' => null,
                'document_number' => str_repeat('A', 101),
            ]
        )
            ->assertUnprocessable()
            ->assertJsonValidationErrors([
                'first_name',
                'document_number',
            ]);
    }

    public function test_guest_search_and_pagination(): void
    {
        $this->loginAs('super_admin');

        $guest = $this->createGuest();

        for ($i = 1; $i <= 21; $i++) {
            Guest::create([
                'first_name' => 'Гость',
                'last_name' => "Клиент {$i}",
                'email' => "client{$i}@example.com",
            ]);
        }

        $this->getJson('/api/v1/guests')
            ->assertOk()
            ->assertJsonCount(20, 'data')
            ->assertJsonPath('meta.total', 22)
            ->assertJsonPath('meta.per_page', 20);

        $this->getJson('/api/v1/guests?page=2')
            ->assertOk()
            ->assertJsonCount(2, 'data');

        $searchTerms = [
            'Иван',
            'Тестов',
            'ivan@example.com',
            '+70000000001',
        ];

        foreach ($searchTerms as $term) {
            $query = http_build_query([
                'search' => $term,
            ]);

            $this->getJson(
                "/api/v1/guests?{$query}"
            )
                ->assertOk()
                ->assertJsonCount(1, 'data')
                ->assertJsonPath(
                    'data.0.id',
                    $guest->id
                );
        }
    }

    public function test_guest_can_be_archived_and_restored(): void
    {
        $this->loginAs('receptionist');

        $guest = $this->createGuest();

        $this->deleteJson(
            "/api/v1/guests/{$guest->id}"
        )->assertOk();

        $this->assertSoftDeleted('guests', [
            'id' => $guest->id,
        ]);

        $this->getJson('/api/v1/guests')
            ->assertOk()
            ->assertJsonCount(0, 'data');

        $this->getJson('/api/v1/guests?archive=archived')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath(
                'data.0.is_archived',
                true
            );

        $this->getJson(
            "/api/v1/guests/{$guest->id}"
        )
            ->assertOk()
            ->assertJsonPath(
                'data.is_archived',
                true
            );

        $this->patchJson(
            "/api/v1/guests/{$guest->id}",
            [
                'first_name' => 'Новое имя',
            ]
        )->assertNotFound();

        $this->patchJson(
            "/api/v1/guests/{$guest->id}/restore"
        )
            ->assertOk()
            ->assertJsonPath(
                'data.is_archived',
                false
            );

        $this->assertDatabaseHas('guests', [
            'id' => $guest->id,
            'deleted_at' => null,
        ]);

        $this->getJson('/api/v1/guests')
            ->assertOk()
            ->assertJsonCount(1, 'data');
    }

    public function test_user_id_cannot_be_assigned_through_guest_api(): void
    {
        $user = $this->loginAs('super_admin');

        $data = $this->guestData();

        $data['user_id'] = $user->id;

        $response = $this->postJson(
            '/api/v1/guests',
            $data
        )->assertCreated();

        $id = $response->json('data.id');

        $this->assertDatabaseHas('guests', [
            'id' => $id,
            'user_id' => null,
        ]);

        $this->patchJson(
            "/api/v1/guests/{$id}",
            [
                'user_id' => $user->id,
            ]
        )->assertOk();

        $this->assertDatabaseHas('guests', [
            'id' => $id,
            'user_id' => null,
        ]);
    }
}