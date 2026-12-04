<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class GuestResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $isDetail = $request->routeIs(
            'guests.show',
            'guests.store',
            'guests.update'
        );

        $canViewSensitive = $isDetail
            && ($request->user()?->hasAccess(
                'guests.update'
            ) ?? false);

        return [
            'id' => $this->id,

            'user_id' => $this->user_id,

            'first_name' => $this->first_name,

            'last_name' => $this->last_name,

            'full_name' => trim(
                $this->last_name . ' ' . $this->first_name
            ),

            'email' => $this->email,

            'phone' => $this->phone,

            'preferences' => $this->when(
                $isDetail,
                fn () => $this->preferences
            ),

            'document_type' => $this->when(
                $canViewSensitive,
                fn () => $this->document_type
            ),

            'document_number' => $this->when(
                $canViewSensitive,
                fn () => $this->document_number
            ),

            'notes' => $this->when(
                $canViewSensitive,
                fn () => $this->notes
            ),

            'is_archived' => $this->resource->trashed(),

            'deleted_at' => $this->deleted_at?->toISOString(),

            'created_at' => $this->created_at?->toISOString(),

            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}