<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\RoomType;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class RoomTypeController extends Controller
{
    public function index()
    {
        $roomTypes = RoomType::query()
            ->withCount('rooms')
            ->orderBy('name')
            ->get();

        return response()->json([
            'data' => $roomTypes,
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => [
                'required',
                'string',
                'max:100',
                'unique:room_types,name',
            ],
            'capacity' => [
                'required',
                'integer',
                'min:1',
                'max:65535',
            ],
            'price_per_night' => [
                'required',
                'numeric',
                'decimal:0,2',
                'min:0',
                'max:99999999.99',
            ],
            'description' => [
                'nullable',
                'string',
            ],
        ]);

        $roomType = RoomType::create($data);

        return response()->json([
            'message' => 'Категория успешно создана',
            'data' => $roomType,
        ], 201);
    }

    public function show(RoomType $roomType)
    {
        return response()->json([
            'data' => $roomType->loadCount('rooms'),
        ]);
    }

    public function update(
        Request $request,
        RoomType $roomType
    ) {
        $data = $request->validate([
            'name' => [
                'sometimes',
                'required',
                'string',
                'max:100',
                Rule::unique('room_types', 'name')
                    ->ignore($roomType->id),
            ],
            'capacity' => [
                'sometimes',
                'required',
                'integer',
                'min:1',
                'max:65535',
            ],
            'price_per_night' => [
                'sometimes',
                'required',
                'numeric',
                'decimal:0,2',
                'min:0',
                'max:99999999.99',
            ],
            'description' => [
                'sometimes',
                'nullable',
                'string',
            ],
        ]);

        $roomType->update($data);

        return response()->json([
            'message' => 'Категория успешно обновлена',
            'data' => $roomType->fresh(),
        ]);
    }

    public function destroy(RoomType $roomType)
    {
        if ($roomType->rooms()->exists()) {
            return response()->json([
                'message' => 'Нельзя удалить категорию, к которой привязаны номера',
            ], 409);
        }

        $roomType->delete();

        return response()->json([
            'message' => 'Категория успешно удалена',
        ]);
    }
}