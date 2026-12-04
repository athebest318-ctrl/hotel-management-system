<?php

namespace App\Http\Requests;

class UpdateGuestRequest extends StoreGuestRequest
{
    protected function permission(): string
    {
        return 'guests.update';
    }

    public function rules(): array
    {
        return array_map(
            static fn (array $rules): array => [
                'sometimes',
                ...$rules,
            ],
            parent::rules()
        );
    }
}