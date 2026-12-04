<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreGuestRequest;
use App\Http\Requests\UpdateGuestRequest;
use App\Http\Resources\GuestResource;
use App\Models\Guest;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class GuestController extends Controller
{
    public function index(Request $request)
    {
        $filters = $request->validate([
            'search' => [
                'nullable',
                'string',
                'max:100',
            ],

            'archive' => [
                'nullable',
                Rule::in([
                    'active',
                    'archived',
                    'all',
                ]),
            ],
        ]);

        $query = Guest::query();

        $archive = $filters['archive'] ?? 'active';

        if ($archive === 'archived') {
            $query->onlyTrashed();
        }

        if ($archive === 'all') {
            $query->withTrashed();
        }

        $search = trim($filters['search'] ?? '');

        if ($search !== '') {
            $query->where(function ($query) use ($search) {

                $value = '%' . $search . '%';

                $query
                    ->where('first_name', 'like', $value)
                    ->orWhere('last_name', 'like', $value)
                    ->orWhere('email', 'like', $value)
                    ->orWhere('phone', 'like', $value);
            });
        }

        $guests = $query
            ->orderBy('last_name')
            ->orderBy('first_name')
            ->orderBy('id')
            ->paginate(20)
            ->withQueryString();

        return GuestResource::collection($guests);
    }

    public function store(StoreGuestRequest $request)
    {
        $guest = Guest::create(
            $request->validated()
        );

        return (new GuestResource($guest))
            ->additional([
                'message' => 'Карточка гостя успешно создана',
            ])
            ->response()
            ->setStatusCode(201);
    }

    public function show(Guest $guest)
    {
        return new GuestResource($guest);
    }

    public function update(
        UpdateGuestRequest $request,
        Guest $guest
    ) {
        $guest->update(
            $request->validated()
        );

        return (new GuestResource($guest))
            ->additional([
                'message' => 'Карточка гостя успешно обновлена',
            ]);
    }

    public function destroy(Guest $guest)
    {
        $guest->delete();

        return response()->json([
            'message' => 'Карточка гостя архивирована',
        ]);
    }

    public function restore(Guest $guest)
    {
        if ($guest->trashed()) {
            $guest->restore();
        }

        return (new GuestResource($guest))
            ->additional([
                'message' => 'Карточка гостя восстановлена',
            ]);
    }
}