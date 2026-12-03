<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Role;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class AuthAccessTest extends TestCase
{
    private const PASSWORD = 'TestPassword2026!';

    protected function setUp(): void
    {
        parent::setUp();

        // Защита рабочей базы данных.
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

    private function createUser(
        string $role = 'guest',
        bool $active = true
    ): User {

        $user = User::factory()->create([
            'password' => self::PASSWORD,
            'is_active' => $active,
        ]);

        $roleId = Role::where('slug', $role)
            ->firstOrFail()
            ->id;

        $user->roles()->attach($roleId);

        return $user;
    }

    public function test_admin_can_login(): void
    {
        $user = $this->createUser('super_admin');

        $response = $this->postJson('/api/v1/login', [
            'email' => $user->email,
            'password' => self::PASSWORD,
        ]);

        $response->assertOk()
            ->assertJsonPath('user.id', $user->id)
            ->assertJsonPath(
                'user.roles.0.slug',
                'super_admin'
            )
            ->assertJsonCount(32, 'user.permissions');

        $this->assertAuthenticatedAs($user, 'web');

        $this->assertNotNull(
            $user->fresh()->last_login_at
        );
    }

    public function test_wrong_password_is_rejected(): void
    {
        $user = $this->createUser();

        $this->postJson('/api/v1/login', [
            'email' => $user->email,
            'password' => 'WrongPassword2026!',
        ])->assertStatus(422);

        $this->assertGuest('web');
    }

    public function test_blocked_user_cannot_login(): void
    {
        $user = $this->createUser(
            'receptionist',
            false
        );

        $this->postJson('/api/v1/login', [
            'email' => $user->email,
            'password' => self::PASSWORD,
        ])->assertStatus(422);

        $this->assertGuest('web');
    }

    public function test_registration_assigns_guest_role(): void
    {
        $superAdminRole = Role::where(
            'slug',
            'super_admin'
        )->firstOrFail();

        $response = $this->postJson('/api/v1/register', [
            'name' => 'Test Guest',
            'email' => 'guest@example.com',
            'password' => self::PASSWORD,
            'password_confirmation' => self::PASSWORD,

            // Попытка получить повышенные права.
            'role_ids' => [$superAdminRole->id],
        ]);

        $response->assertCreated()
            ->assertJsonPath('user.roles.0.slug', 'guest')
            ->assertJsonCount(1, 'user.roles');

        $user = User::where(
            'email',
            'guest@example.com'
        )->firstOrFail();

        $this->assertTrue($user->hasRole('guest'));

        $this->assertFalse(
            $user->hasRole('super_admin')
        );
    }

    public function test_unauthenticated_user_cannot_view_profile(): void
    {
        $this->getJson('/api/v1/me')
            ->assertUnauthorized();
    }

    public function test_admin_can_view_users(): void
    {
        $admin = $this->createUser('super_admin');

        $this->createUser('guest');

        $this->actingAs($admin, 'web')
            ->getJson('/api/v1/users')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('meta.total', 2);
    }

    public function test_guest_cannot_view_users(): void
    {
        $guest = $this->createUser('guest');

        $this->actingAs($guest, 'web')
            ->getJson('/api/v1/users')
            ->assertForbidden();
    }

    public function test_guest_cannot_change_roles(): void
    {
        $guest = $this->createUser('guest');

        $role = Role::where(
            'slug',
            'super_admin'
        )->firstOrFail();

        $this->actingAs($guest, 'web')
            ->putJson(
                "/api/v1/users/{$guest->id}/roles",
                [
                    'role_ids' => [$role->id],
                ]
            )
            ->assertForbidden();

        $this->assertTrue(
            $guest->fresh()->hasRole('guest')
        );

        $this->assertFalse(
            $guest->fresh()->hasRole('super_admin')
        );
    }

    public function test_user_can_update_profile(): void
    {
        $user = $this->createUser('guest');

        $this->actingAs($user, 'web')
            ->patchJson('/api/v1/profile', [
                'name' => 'Updated Guest',
                'email' => $user->email,
                'phone' => '+70000000000',
            ])
            ->assertOk()
            ->assertJsonPath(
                'user.name',
                'Updated Guest'
            );

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'name' => 'Updated Guest',
            'phone' => '+70000000000',
        ]);
    }

    public function test_admin_cannot_block_himself(): void
    {
        $admin = $this->createUser('super_admin');

        $this->actingAs($admin, 'web')
            ->patchJson(
                "/api/v1/users/{$admin->id}/status",
                [
                    'is_active' => false,
                ]
            )
            ->assertForbidden();

        $this->assertTrue(
            $admin->fresh()->is_active
        );
    }

    public function test_user_can_logout(): void
    {
        $user = $this->createUser('guest');

        $this->postJson('/api/v1/login', [
            'email' => $user->email,
            'password' => self::PASSWORD,
        ])->assertOk();

        $this->postJson('/api/v1/logout')
            ->assertOk();

        $this->assertGuest('web');
    }
}