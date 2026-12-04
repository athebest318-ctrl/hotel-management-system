<?php

namespace Tests\Feature;

use App\Models\Floor;
use App\Models\RoomType;
use App\Models\Role;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class RoomStatusHistoryTest extends TestCase
{
    private User $admin;
    private Floor $floor;
    private RoomType $roomType;

    protected function setUp(): void
    {
        parent::setUp();

        // Защита рабочей базы MySQL.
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

        $this->admin = User::factory()->create([
            'is_active' => true,
        ]);

        $role = Role::where('slug', 'super_admin')
            ->firstOrFail();

        $this->admin->roles()->attach($role->id);

        $this->actingAs($this->admin, 'web');

        $this->floor = Floor::create([
            'number' => 1,
            'name' => 'Первый этаж',
        ]);

        $this->roomType = RoomType::create([
            'name' => 'Стандарт',
            'capacity' => 2,
            'price_per_night' => '15000.00',
        ]);
    }

    private function createRoom(): int
    {
        $response = $this->postJson('/api/v1/rooms', [
            'number' => '101',
            'floor_id' => $this->floor->id,
            'room_type_id' => $this->roomType->id,
        ])->assertCreated();

        return (int) $response->json('data.id');
    }

    public function test_initial_status_is_recorded(): void
    {
        $id = $this->createRoom();

        $this->assertDatabaseHas(
            'room_status_history',
            [
                'room_id' => $id,
                'room_number' => '101',
                'previous_status' => null,
                'new_status' => 'available',
                'changed_by' => $this->admin->id,
            ]
        );

        $this->assertDatabaseCount(
            'room_status_history',
            1
        );
    }

    public function test_status_change_is_recorded(): void
    {
        $id = $this->createRoom();

        $this->patchJson("/api/v1/rooms/{$id}", [
            'status' => 'maintenance',
        ])->assertOk();

        $this->assertDatabaseHas(
            'room_status_history',
            [
                'room_id' => $id,
                'previous_status' => 'available',
                'new_status' => 'maintenance',
                'changed_by' => $this->admin->id,
            ]
        );

        $this->assertDatabaseHas('rooms', [
            'id' => $id,
            'status' => 'maintenance',
        ]);

        $this->assertDatabaseCount(
            'room_status_history',
            2
        );
    }

    public function test_unchanged_status_is_not_recorded(): void
    {
        $id = $this->createRoom();

        $this->patchJson("/api/v1/rooms/{$id}", [
            'notes' => 'Updated notes',
            'status' => 'available',
        ])->assertOk();

        $this->assertDatabaseCount(
            'room_status_history',
            1
        );
    }

    public function test_history_survives_room_deletion(): void
    {
        $id = $this->createRoom();

        $this->deleteJson("/api/v1/rooms/{$id}")
            ->assertOk();

        $this->assertDatabaseMissing('rooms', [
            'id' => $id,
        ]);

        $this->assertDatabaseHas(
            'room_status_history',
            [
                'room_id' => null,
                'room_number' => '101',
                'new_status' => 'available',
                'changed_by' => $this->admin->id,
            ]
        );
    }
}