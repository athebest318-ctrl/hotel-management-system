<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Floor;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class FloorController extends Controller
{
    public function index()
    {
        $floors = Floor::query()
            ->withCount('rooms')
            ->orderBy('number')
            ->get();

        return response()->json([
            'data' => $floors,
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'number' => [
                'required',
                'integer',
                'between:-32768,32767',
                'unique:floors,number',
            ],
            'name' => [
                'nullable',
                'string',
                'max:100',
            ],
        ]);

        $floor = Floor::create($data);

        return response()->json([
            'message' => 'Этаж успешно создан',
            'data' => $floor,
        ], 201);
    }

    public function show(Floor $floor)
    {
        return response()->json([
            'data' => $floor->loadCount('rooms'),
        ]);
    }

    public function update(Request $request, Floor $floor)
    {
        $data = $request->validate([
            'number' => [
                'sometimes',
                'required',
                'integer',
                'between:-32768,32767',
                Rule::unique('floors', 'number')
                    ->ignore($floor->id),
            ],
            'name' => [
                'sometimes',
                'nullable',
                'string',
                'max:100',
            ],
        ]);

        $floor->update($data);

        return response()->json([
            'message' => 'Этаж успешно обновлён',
            'data' => $floor->fresh(),
        ]);
    }

    public function destroy(Floor $floor)
    {
        if ($floor->rooms()->exists()) {
            return response()->json([
                'message' => 'Нельзя удалить этаж, на котором есть номера',
            ], 409);
        }

        $floor->delete();

        return response()->json([
            'message' => 'Этаж успешно удалён',
        ]);
    }
}