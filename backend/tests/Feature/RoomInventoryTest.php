<?php

namespace Tests\Feature;

use App\Models\Floor;
use App\Models\RoomType;
use App\Models\Room;
use App\Models\Role;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class RoomInventoryTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        // Защищаем рабочую базу MySQL.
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
        string $role = 'super_admin'
    ): User {
        $user = User::factory()->create([
            'is_active' => true,
        ]);

        $roleId = Role::where('slug', $role)
            ->firstOrFail()
            ->id;

        $user->roles()->attach($roleId);

        return $user;
    }

    private function createFloor(
        int $number = 1
    ): Floor {
        return Floor::create([
            'number' => $number,
            'name' => "Этаж {$number}",
        ]);
    }

    private function createRoomType(
        string $name = 'Стандарт'
    ): RoomType {
        return RoomType::create([
            'name' => $name,
            'capacity' => 2,
            'price_per_night' => '15000.00',
        ]);
    }

    public function test_unauthenticated_access_is_denied(): void
    {
        $this->getJson('/api/v1/floors')
            ->assertUnauthorized();

        $this->getJson('/api/v1/room-types')
            ->assertUnauthorized();

        $this->getJson('/api/v1/rooms')
            ->assertUnauthorized();
    }

    public function test_guest_cannot_manage_rooms(): void
    {
        $guest = $this->createUser('guest');

        $this->actingAs($guest, 'web');

        $this->getJson('/api/v1/rooms')
            ->assertForbidden();

        $this->postJson('/api/v1/floors', [
            'number' => 1,
        ])->assertForbidden();

        $this->postJson('/api/v1/room-types', [])
            ->assertForbidden();

        $this->postJson('/api/v1/rooms', [])
            ->assertForbidden();
    }

    public function test_admin_can_view_rooms(): void
    {
        $admin = $this->createUser('admin');

        $this->actingAs($admin, 'web')
            ->getJson('/api/v1/rooms')
            ->assertOk();
    }

    public function test_floor_crud(): void
    {
        $this->actingAs(
            $this->createUser(),
            'web'
        );

        $response = $this->postJson('/api/v1/floors', [
            'number' => 1,
            'name' => 'Первый этаж',
        ])->assertCreated()
          ->assertJsonPath('data.number', 1);

        $id = $response->json('data.id');

        $this->getJson("/api/v1/floors/{$id}")
            ->assertOk();

        $this->patchJson("/api/v1/floors/{$id}", [
            'name' => 'Обновлённый этаж',
        ])->assertOk()
          ->assertJsonPath(
              'data.name',
              'Обновлённый этаж'
          );

        $this->getJson('/api/v1/floors')
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $this->deleteJson("/api/v1/floors/{$id}")
            ->assertOk();

        $this->assertDatabaseMissing('floors', [
            'id' => $id,
        ]);
    }

    public function test_room_type_crud(): void
    {
        $this->actingAs(
            $this->createUser(),
            'web'
        );

        $response = $this->postJson(
            '/api/v1/room-types',
            [
                'name' => 'Комфорт',
                'capacity' => 2,
                'price_per_night' => '30000.00',
            ]
        )->assertCreated();

        $id = $response->json('data.id');

        $this->getJson("/api/v1/room-types/{$id}")
            ->assertOk();

        $this->patchJson(
            "/api/v1/room-types/{$id}",
            [
                'price_per_night' => '35000.00',
            ]
        )->assertOk()
         ->assertJsonPath(
             'data.price_per_night',
             '35000.00'
         );

        $this->getJson('/api/v1/room-types')
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $this->deleteJson("/api/v1/room-types/{$id}")
            ->assertOk();

        $this->assertDatabaseMissing('room_types', [
            'id' => $id,
        ]);
    }

    public function test_room_crud(): void
    {
        $this->actingAs(
            $this->createUser(),
            'web'
        );

        $floor = $this->createFloor();
        $type = $this->createRoomType();

        $response = $this->postJson('/api/v1/rooms', [
            'number' => '101',
            'floor_id' => $floor->id,
            'room_type_id' => $type->id,
        ])->assertCreated()
          ->assertJsonPath(
              'data.status',
              'available'
          );

        $id = $response->json('data.id');

        $this->getJson("/api/v1/rooms/{$id}")
            ->assertOk()
            ->assertJsonPath(
                'data.floor.id',
                $floor->id
            )
            ->assertJsonPath(
                'data.room_type.id',
                $type->id
            );

        $this->patchJson("/api/v1/rooms/{$id}", [
            'number' => '102',
            'status' => 'cleaning',
        ])->assertOk()
          ->assertJsonPath('data.number', '102')
          ->assertJsonPath(
              'data.status',
              'cleaning'
          );

        $this->deleteJson("/api/v1/rooms/{$id}")
            ->assertOk();

        $this->assertDatabaseMissing('rooms', [
            'id' => $id,
        ]);
    }

    public function test_room_validation(): void
    {
        $this->actingAs(
            $this->createUser(),
            'web'
        );

        $floor = $this->createFloor();
        $type = $this->createRoomType();

        $data = [
            'number' => '101',
            'floor_id' => $floor->id,
            'room_type_id' => $type->id,
        ];

        $this->postJson('/api/v1/rooms', $data)
            ->assertCreated();

        // Запрет дублирования номера.
        $this->postJson('/api/v1/rooms', $data)
            ->assertUnprocessable()
            ->assertJsonValidationErrors('number');

        // Несуществующий этаж и неизвестный статус.
        $this->postJson('/api/v1/rooms', [
            ...$data,
            'number' => '102',
            'floor_id' => 999999,
            'status' => 'invalid_status',
        ])->assertUnprocessable()
          ->assertJsonValidationErrors([
              'floor_id',
              'status',
          ]);

        // Некорректная стоимость и вместимость.
        $this->postJson('/api/v1/room-types', [
            'name' => 'Invalid',
            'capacity' => 0,
            'price_per_night' => -1000,
        ])->assertUnprocessable()
          ->assertJsonValidationErrors([
              'capacity',
              'price_per_night',
          ]);
    }

    public function test_room_search_and_filters(): void
    {
        $this->actingAs(
            $this->createUser(),
            'web'
        );

        $floor1 = $this->createFloor(1);
        $floor2 = $this->createFloor(2);

        $type1 = $this->createRoomType('Стандарт');
        $type2 = $this->createRoomType('Люкс');

        Room::create([
            'number' => '101',
            'floor_id' => $floor1->id,
            'room_type_id' => $type1->id,
            'status' => 'available',
        ]);

        Room::create([
            'number' => '102',
            'floor_id' => $floor1->id,
            'room_type_id' => $type1->id,
            'status' => 'occupied',
        ]);

        Room::create([
            'number' => '201',
            'floor_id' => $floor2->id,
            'room_type_id' => $type2->id,
            'status' => 'available',
        ]);

        $this->getJson('/api/v1/rooms?search=101')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.number', '101');

        $this->getJson(
            "/api/v1/rooms?floor_id={$floor1->id}"
        )->assertOk()
         ->assertJsonCount(2, 'data');

        $this->getJson(
            "/api/v1/rooms?room_type_id={$type2->id}"
        )->assertOk()
         ->assertJsonCount(1, 'data');

        $this->getJson(
            '/api/v1/rooms?status=available'
        )->assertOk()
         ->assertJsonCount(2, 'data');

        $this->getJson(
            "/api/v1/rooms?floor_id={$floor1->id}&status=available"
        )->assertOk()
         ->assertJsonCount(1, 'data')
         ->assertJsonPath('data.0.number', '101');
    }

    public function test_protected_records_cannot_be_deleted(): void
    {
        $this->actingAs(
            $this->createUser(),
            'web'
        );

        $floor = $this->createFloor();
        $type = $this->createRoomType();

        $room = Room::create([
            'number' => '101',
            'floor_id' => $floor->id,
            'room_type_id' => $type->id,
            'status' => 'occupied',
        ]);

        $this->deleteJson(
            "/api/v1/floors/{$floor->id}"
        )->assertStatus(409);

        $this->deleteJson(
            "/api/v1/room-types/{$type->id}"
        )->assertStatus(409);

        $this->deleteJson(
            "/api/v1/rooms/{$room->id}"
        )->assertStatus(409);

        $this->assertDatabaseHas('rooms', [
            'id' => $room->id,
        ]);

        $this->assertDatabaseHas('floors', [
            'id' => $floor->id,
        ]);

        $this->assertDatabaseHas('room_types', [
            'id' => $type->id,
        ]);
    }
}