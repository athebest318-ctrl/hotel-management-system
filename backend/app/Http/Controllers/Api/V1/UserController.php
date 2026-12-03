<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Models\Role;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    public function index(Request $request)
    {
        $query = User::with('roles.permissions');

        if ($request->filled('search')) {
            $search = $request->input('search');

            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%");
            });
        }

        return UserResource::collection(
            $query->orderByDesc('id')->paginate(20)
        );
    }

    public function show(User $user)
    {
        return new UserResource($user);
    }

    public function roles()
    {
        return response()->json([
            'roles' => Role::orderBy('id')->get([
                'id',
                'name',
                'slug',
                'description',
            ]),
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => [
                'required',
                'email',
                'max:255',
                'unique:users,email',
            ],
            'phone' => ['nullable', 'string', 'max:30'],
            'password' => [
                'required',
                'string',
                'min:12',
                'max:72',
            ],
            'role_ids' => ['required', 'array', 'min:1'],
            'role_ids.*' => [
                'integer',
                'distinct',
                'exists:roles,id',
            ],
        ]);

        $user = DB::transaction(function () use ($data) {

            $user = User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'phone' => $data['phone'] ?? null,
                'password' => $data['password'],
            ]);

            $user->roles()->sync($data['role_ids']);

            return $user->refresh();
        });

        return response()->json([
            'message' => 'Пользователь создан.',
            'user' => new UserResource($user),
        ], 201);
    }

    public function update(Request $request, User $user)
    {
        $data = $request->validate([
            'name' => [
                'sometimes',
                'required',
                'string',
                'max:255',
            ],
            'email' => [
                'sometimes',
                'required',
                'email',
                'max:255',
                Rule::unique('users')->ignore($user->id),
            ],
            'phone' => [
                'sometimes',
                'nullable',
                'string',
                'max:30',
            ],
        ]);

        $user->fill($data);

        if ($user->isDirty('email')) {
            $user->email_verified_at = null;
        }

        $user->save();

        return response()->json([
            'message' => 'Пользователь обновлён.',
            'user' => new UserResource($user),
        ]);
    }

    public function updateRoles(Request $request, User $user)
    {
        if ($request->user()->id === $user->id
            || $user->hasRole('super_admin')) {
            return response()->json([
                'message' => 'Изменение ролей этой учётной записи запрещено.',
            ], 403);
        }

        $data = $request->validate([
            'role_ids' => ['required', 'array', 'min:1'],
            'role_ids.*' => [
                'integer',
                'distinct',
                'exists:roles,id',
            ],
        ]);

        $user->roles()->sync($data['role_ids']);

        return response()->json([
            'message' => 'Роли обновлены.',
            'user' => new UserResource($user->refresh()),
        ]);
    }

    public function updateStatus(Request $request, User $user)
    {
        if ($request->user()->id === $user->id
            || $user->hasRole('super_admin')) {
            return response()->json([
                'message' => 'Изменение статуса этой учётной записи запрещено.',
            ], 403);
        }

        $data = $request->validate([
            'is_active' => ['required', 'boolean'],
        ]);

        $user->forceFill([
            'is_active' => $data['is_active'],
        ])->save();

        if (!$user->is_active) {
            DB::table('sessions')
                ->where('user_id', $user->id)
                ->delete();

            $user->tokens()->delete();
        }

        return response()->json([
            'message' => 'Статус пользователя обновлён.',
            'user' => new UserResource($user),
        ]);
    }
}