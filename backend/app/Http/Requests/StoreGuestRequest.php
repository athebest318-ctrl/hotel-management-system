<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreGuestRequest extends FormRequest
{
    protected function permission(): string
    {
        return 'guests.create';
    }

    public function authorize(): bool
    {
        $user = $this->user();

        if (!$user || !$user->hasAccess($this->permission())) {
            return false;
        }

        $sensitiveFields = [
            'document_type',
            'document_number',
            'notes',
        ];

        $containsSensitiveFields = count(
            array_intersect(
                array_keys($this->all()),
                $sensitiveFields
            )
        ) > 0;

        if (
            $containsSensitiveFields &&
            !$user->hasAccess('guests.update')
        ) {
            return false;
        }

        return true;
    }

    public function rules(): array
    {
        return [
            'first_name' => [
                'required',
                'string',
                'max:100',
            ],

            'last_name' => [
                'required',
                'string',
                'max:100',
            ],

            'email' => [
                'nullable',
                'email',
                'max:255',
            ],

            'phone' => [
                'nullable',
                'string',
                'max:30',
            ],

            'document_type' => [
                'nullable',
                'string',
                'max:30',
            ],

            'document_number' => [
                'nullable',
                'string',
                'max:100',
            ],

            'preferences' => [
                'nullable',
                'string',
                'max:2000',
            ],

            'notes' => [
                'nullable',
                'string',
                'max:5000',
            ],
        ];
    }

    public function attributes(): array
    {
        return [
            'first_name' => 'имя',
            'last_name' => 'фамилия',
            'email' => 'электронная почта',
            'phone' => 'телефон',
            'document_type' => 'тип документа',
            'document_number' => 'номер документа',
            'preferences' => 'предпочтения',
            'notes' => 'служебные заметки',
        ];
    }
}