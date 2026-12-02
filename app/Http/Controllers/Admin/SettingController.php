<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\PlatformSettingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SettingController extends Controller
{
    public function __construct(protected PlatformSettingService $settings) {}

    public function index(): Response
    {
        return Inertia::render('admin/settings/index', [
            'settings' => $this->settings->all()->map(fn ($setting) => [
                'id' => $setting->id,
                'key' => $setting->key,
                'label' => $setting->label,
                'value' => $setting->value,
                'type' => $setting->type,
                'is_public' => $setting->is_public,
            ]),
            'canUpdate' => request()->user()->can('settings.update'),
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'support_email' => ['required', 'email', 'max:150'],
            'help_url' => ['nullable', 'url', 'max:255'],
            'default_currency' => ['required', 'string', 'max:10'],
            'group_creation' => ['sometimes', 'boolean'],
        ]);

        $this->settings->update([
            'platform.name' => $data['name'],
            'platform.support_email' => $data['support_email'],
            'platform.help_url' => $data['help_url'] ?? '',
            'platform.default_currency' => $data['default_currency'],
            'platform.group_creation' => $request->boolean('group_creation'),
        ], $request->user());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Platform settings saved.']);

        return redirect()->back();
    }
}
