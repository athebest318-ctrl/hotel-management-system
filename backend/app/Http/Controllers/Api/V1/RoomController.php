<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Room;
use App\Services\RoomInventoryService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class RoomController extends Controller
{
    public function __construct(
        private readonly RoomInventoryService $service
    ) {}

    public function index(Request $request)
    {
        $filters = $request->validate([
            'search' => [
                'nullable',
                'string',
                'max:10',
            ],
            'floor_id' => [
                'nullable',
                'integer',
                'exists:floors,id',
            ],
            'room_type_id' => [
                'nullable',
                'integer',
                'exists:room_types,id',
            ],
            'status' => [
                'nullable',
                Rule::in(Room::STATUSES),
            ],
        ]);

        $query = Room::query()
            ->with(['floor', 'roomType']);

        if (isset($filters['search'])) {
            $query->where(
                'number',
                'like',
                '%' . $filters['search'] . '%'
            );
        }

        if (isset($filters['floor_id'])) {
            $query->where(
                'floor_id',
                $filters['floor_id']
            );
        }

        if (isset($filters['room_type_id'])) {
            $query->where(
                'room_type_id',
                $filters['room_type_id']
            );
        }

        if (isset($filters['status'])) {
            $query->where(
                'status',
                $filters['status']
            );
        }

        $rooms = $query
            ->orderBy('floor_id')
            ->orderBy('number')
            ->get();

        return response()->json([
            'data' => $rooms,
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'floor_id' => [
                'required',
                'integer',
                'exists:floors,id',
            ],
            'room_type_id' => [
                'required',
                'integer',
                'exists:room_types,id',
            ],
            'number' => [
                'required',
                'string',
                'max:10',
                'unique:rooms,number',
            ],
            'status' => [
                'sometimes',
                'required',
                Rule::in(Room::STATUSES),
            ],
            'notes' => [
                'nullable',
                'string',
            ],
        ]);

        $room = $this->service->create(
            $data,
            $request->user()->id
        );

        return response()->json([
            'message' => 'Номер успешно создан',
            'data' => $room,
        ], 201);
    }

    public function show(Room $room)
    {
        return response()->json([
            'data' => $room->load([
                'floor',
                'roomType',
            ]),
        ]);
    }

    public function update(
        Request $request,
        Room $room
    ) {
        $data = $request->validate([
            'floor_id' => [
                'sometimes',
                'required',
                'integer',
                'exists:floors,id',
            ],
            'room_type_id' => [
                'sometimes',
                'required',
                'integer',
                'exists:room_types,id',
            ],
            'number' => [
                'sometimes',
                'required',
                'string',
                'max:10',
                Rule::unique('rooms', 'number')
                    ->ignore($room->id),
            ],
            'status' => [
                'sometimes',
                'required',
                Rule::in(Room::STATUSES),
            ],
            'notes' => [
                'sometimes',
                'nullable',
                'string',
            ],
        ]);

        $updatedRoom = $this->service->update(
            $room,
            $data,
            $request->user()->id
        );

        return response()->json([
            'message' => 'Номер успешно обновлён',
            'data' => $updatedRoom,
        ]);
    }

    public function destroy(Room $room)
    {
        return DB::transaction(function () use ($room) {

            $lockedRoom = Room::query()
                ->whereKey($room->id)
                ->lockForUpdate()
                ->firstOrFail();

            if (
                $lockedRoom->status ===
                Room::STATUS_OCCUPIED
            ) {
                return response()->json([
                    'message' => 'Нельзя удалить занятый номер',
                ], 409);
            }

            $lockedRoom->delete();

            return response()->json([
                'message' => 'Номер успешно удалён',
            ]);
        });
    }
}