<?php

namespace App\Services;

use App\Models\Room;
use App\Models\RoomStatusHistory;
use Illuminate\Support\Facades\DB;

class RoomInventoryService
{
    public function create(
        array $data,
        int $userId
    ): Room {
        return DB::transaction(function () use ($data, $userId) {

            $room = Room::create($data);

            $this->recordStatus(
                $room,
                null,
                $userId
            );

            return $room->load([
                'floor',
                'roomType',
            ]);
        });
    }

    public function update(
        Room $room,
        array $data,
        int $userId
    ): Room {
        return DB::transaction(function () use (
            $room,
            $data,
            $userId
        ) {

            $lockedRoom = Room::query()
                ->whereKey($room->id)
                ->lockForUpdate()
                ->firstOrFail();

            $previousStatus = $lockedRoom->status;

            $lockedRoom->update($data);

            if ($previousStatus !== $lockedRoom->status) {

                $this->recordStatus(
                    $lockedRoom,
                    $previousStatus,
                    $userId
                );
            }

            return $lockedRoom->load([
                'floor',
                'roomType',
            ]);
        });
    }

    private function recordStatus(
        Room $room,
        ?string $previousStatus,
        int $userId
    ): void {
        RoomStatusHistory::create([
            'room_id' => $room->id,
            'changed_by' => $userId,
            'room_number' => $room->number,
            'previous_status' => $previousStatus,
            'new_status' => $room->status,
        ]);
    }
}