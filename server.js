"use strict";

// ===========================================================================
// v-news-ticker (server)
// Forwards to the clientside tickers. Pass null as client to send to everyone.
// ===========================================================================

exportFunction("create", create);
exportFunction("destroy", destroy);
exportFunction("destroyAll", destroyAll);
exportFunction("setText", setText);

// ===========================================================================

// options: { text, speed, position, size, textColour, backgroundColour, repeat, direction, fontName } (all optional)
// Sent as JSON so any option can be left out
function create(client, name, options) {
	options = Object.assign({}, options || {});

	// Vec2 doesn't serialize to JSON, send as plain arrays
	["position", "size"].forEach((key) => {
		if (options[key] != null && !Array.isArray(options[key])) {
			options[key] = [options[key].x, options[key].y];
		}
	});

	triggerNetworkEvent("v.newsTicker.create", client, name, JSON.stringify(options));
}

// ===========================================================================

function destroy(client, name) {
	triggerNetworkEvent("v.newsTicker.destroy", client, name);
}

// ===========================================================================

function destroyAll(client) {
	triggerNetworkEvent("v.newsTicker.destroyAll", client);
}

// ===========================================================================

function setText(client, name, text) {
	triggerNetworkEvent("v.newsTicker.setText", client, name, text);
}

// ===========================================================================
