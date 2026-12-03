<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckPermission
{
    public function handle(
        Request $request,
        Closure $next,
        string $permission
    ): Response {

        $user = $request->user();

        if (!$user) {
            return response()->json([
                'message' => 'Необходимо авторизоваться.',
            ], 401);
        }

        if (!$user->hasAccess($permission)) {
            return response()->json([
                'message' => 'Недостаточно прав доступа.',
            ], 403);
        }

        return $next($request);
    }
}