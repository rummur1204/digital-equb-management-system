<?php

namespace App\Services;

use App\Models\PlatformSetting;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;

class PlatformSettingService
{
    public function __construct(protected AuditService $auditService) {}

    /**
     * Platform-level configuration only. Group financial rules stay in the
     * versioned EqubGroupRule records and are never overridden here.
     *
     * @var array<int, array{key: string, label: string, type: string, value: string, is_public: bool}>
     */
    public const DEFAULTS = [
        [
            'key' => 'platform.name',
            'label' => 'Platform name',
            'type' => 'text',
            'value' => 'Equb Manager',
            'is_public' => true,
        ],
        [
            'key' => 'platform.support_email',
            'label' => 'Support email',
            'type' => 'email',
            'value' => 'support@example.com',
            'is_public' => true,
        ],
        [
            'key' => 'platform.help_url',
            'label' => 'Help and documentation URL',
            'type' => 'url',
            'value' => '',
            'is_public' => true,
        ],
        [
            'key' => 'platform.default_currency',
            'label' => 'Default currency',
            'type' => 'text',
            'value' => 'ETB',
            'is_public' => false,
        ],
        [
            'key' => 'platform.group_creation',
            'label' => 'Allow new group creation',
            'type' => 'boolean',
            'value' => '1',
            'is_public' => false,
        ],
    ];

    public function ensureDefaults(): void
    {
        foreach (self::DEFAULTS as $setting) {
            PlatformSetting::firstOrCreate(
                ['key' => $setting['key']],
                [
                    'label' => $setting['label'],
                    'type' => $setting['type'],
                    'value' => $setting['value'],
                    'is_public' => $setting['is_public'],
                ],
            );
        }
    }

    /**
     * @return Collection<int, PlatformSetting>
     */
    public function all(): Collection
    {
        $this->ensureDefaults();

        return PlatformSetting::query()->orderBy('key')->get();
    }

    /**
     * @param  array<string, mixed>  $values
     */
    public function update(array $values, User $actor): void
    {
        DB::transaction(function () use ($values) {
            $this->ensureDefaults();

            foreach ($values as $key => $value) {
                $setting = PlatformSetting::where('key', $key)->first();

                if (! $setting) {
                    continue;
                }

                $newValue = $setting->type === 'boolean'
                    ? ($value ? '1' : '0')
                    : trim((string) $value);

                if ($setting->value === $newValue) {
                    continue;
                }

                $before = ['value' => $setting->value];
                $setting->update(['value' => $newValue]);

                $this->auditService->log(
                    event: 'platform_setting.updated',
                    auditable: $setting,
                    before: $before,
                    after: ['value' => $newValue],
                );
            }
        });
    }
}
