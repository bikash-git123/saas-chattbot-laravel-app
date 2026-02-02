<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

Route::post('/api/chat/send', function (Illuminate\Http\Request $request) {
    // Static API Key Validation
    $apiKey = $request->header('X-API-KEY');
    $validKey = 'static-demo-key-2026'; // REPLCE THIS with your logic later

    if ($apiKey !== $validKey) {
        return response()->json(['reply' => 'Unauthorized: Invalid API Key'], 401);
    }

    $message = strtolower($request->input('message'));

    if (str_contains($message, 'hello') || str_contains($message, 'hi')) {
        $reply = "Hello there! How can I assist you with our SaaS platform today?";
    } elseif (str_contains($message, 'pricing') || str_contains($message, 'cost')) {
        $reply = "Our pricing starts at $29/mo for the Basic plan. You can check our pricing page for more details.";
    } elseif (str_contains($message, 'feature') || str_contains($message, 'help')) {
        $reply = "We offer a wide range of features including analytics, automation, and 24/7 support. What specific feature are you interested in?";
    } else {
        $reply = "That's interesting! I'm just a simple bot for now, but I'm learning more every day.";
    }

    return response()->json(['reply' => $reply]);
});
