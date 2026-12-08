"use strict";

// ===========================================================================
// v-news-ticker (client)
// One line of text scrolling across a box on screen (marquee).
// Position and size are percentages of the screen, same as v-progressbars:
//   position [50, 97] = box centred horizontally, 97% down the screen
//   size [100, 4]     = full screen width, 4% of the screen height tall
// ===========================================================================

// Defaults (used when create() gets null/undefined for that arg)
let newsTickerDefaultSpeed = 10.0;										// Percent of screen width scrolled per second
let newsTickerDefaultPosition = [50.0, 97.0];							// Box centre, percent of screen [x, y]
let newsTickerDefaultSize = [100.0, 4.0];								// Box size, percent of screen [w, h]
let newsTickerDefaultTextColour = toColour(255, 255, 255, 255);
let newsTickerDefaultBackgroundColour = toColour(0, 0, 0, 160);
let newsTickerDefaultRepeat = true;										// true = loop forever, false = once, number = that many passes
let newsTickerDefaultDirection = 0;										// 0 = right to left, 1 = left to right
let newsTickerDefaultFontName = "Arial";

// Text layout
let newsTickerTextSizeScale = 0.7;										// Font size as a fraction of the box height (in pixels)
let newsTickerMinTextSize = 8.0;										// Smallest font size allowed, in pixels
let newsTickerTextShadow = true;
let newsTickerLoopGap = 0.0;											// Extra gap before the text re-enters, percent of box width

// Misc
let newsTickerLogging = true;											// Log create/destroy to console

// Directions
const V_NEWS_TICKER_DIR_RTL = 0;
const V_NEWS_TICKER_DIR_LTR = 1;

// ===========================================================================

let newsTickers = [];
let newsTickerFonts = {};

// ===========================================================================

class NewsTicker {
	constructor(name) {
		this.name = name;
		this.text = "";
		this.speed = newsTickerDefaultSpeed;
		this.position = new Vec2(0.0, 0.0);
		this.size = new Vec2(0.0, 0.0);
		this.textColour = newsTickerDefaultTextColour;
		this.backgroundColour = newsTickerDefaultBackgroundColour;
		this.repeat = newsTickerDefaultRepeat;
		this.direction = newsTickerDefaultDirection;
		this.fontName = newsTickerDefaultFontName;

		this.startTick = 0;
		this.passes = 0;
		this.enabled = false;

		// Layout cache, rebuilt when text, size, font or resolution changes
		this.font = null;
		this.layoutKey = "";
		this.charOffsets = [];
		this.textWidth = 0;
		this.textHeight = 0;
	}

	// Any option left out uses its newsTickerDefault* value
	update(options) {
		let position = toVec2(options.position, newsTickerDefaultPosition);
		let size = toVec2(options.size, newsTickerDefaultSize);

		this.text = (options.text != null) ? String(options.text) : "";
		this.speed = (options.speed != null) ? Number(options.speed) : newsTickerDefaultSpeed;
		this.position = new Vec2(position.x / 100, position.y / 100);
		this.size = new Vec2(size.x / 100, size.y / 100);
		this.textColour = (options.textColour != null) ? options.textColour : newsTickerDefaultTextColour;
		this.backgroundColour = (options.backgroundColour != null) ? options.backgroundColour : newsTickerDefaultBackgroundColour;
		this.repeat = (options.repeat != null) ? options.repeat : newsTickerDefaultRepeat;
		this.direction = (options.direction != null) ? options.direction : newsTickerDefaultDirection;
		this.fontName = options.fontName || newsTickerDefaultFontName;
		this.layoutKey = "";
	}

	setText(text) {
		this.text = ((text != null) ? String(text) : "");
		this.layoutKey = "";
	}

	start() {
		this.startTick = sdl.ticks;
		this.passes = 0;
		this.enabled = true;
	}

	stop() {
		this.enabled = false;
	}

	// Measures the x offset of every character once, so render() can clip per character
	buildLayout(boxHeight) {
		let textSize = Math.max(newsTickerMinTextSize, Math.round(boxHeight * newsTickerTextSizeScale));
		let key = `${this.text}|${this.fontName}|${textSize}`;
		if (key == this.layoutKey) {
			return this.font != null;
		}

		this.font = getFont(this.fontName, textSize);
		this.charOffsets = [];
		this.textWidth = 0;
		this.textHeight = 0;
		if (this.font == null) {
			return false;
		}

		// Trailing spaces measure as zero width, so measure with a marker char on the end and subtract it
		let markerWidth = measureText(this.font, "|").x;
		for (let i = 0; i <= this.text.length; i++) {
			this.charOffsets.push((i == 0) ? 0 : measureText(this.font, this.text.substring(0, i) + "|").x - markerWidth);
		}

		this.textWidth = this.charOffsets[this.text.length];
		this.textHeight = measureText(this.font, this.text || "|").y;
		this.layoutKey = key;
		return true;
	}

	// Returns false when the ticker has finished all its passes
	render() {
		if (!this.enabled) {
			return true;
		}

		let size = new Vec2(game.width * this.size.x, game.height * this.size.y);
		let position = new Vec2(game.width * this.position.x, game.height * this.position.y);
		let boxLeft = position.x - (size.x / 2);
		let boxTop = position.y - (size.y / 2);
		let boxRight = boxLeft + size.x;

		graphics.drawRectangle(null, [boxLeft, boxTop], [size.x, size.y], this.backgroundColour, this.backgroundColour, this.backgroundColour, this.backgroundColour);

		if (this.text == "" || !this.buildLayout(size.y)) {
			return true;
		}

		// One pass = text enters on one side of the box and fully leaves the other
		let travel = size.x + this.textWidth + (size.x * newsTickerLoopGap / 100);
		let pixelsPerSecond = Math.max(0.001, game.width * this.speed / 100);
		let distance = ((sdl.ticks - this.startTick) / 1000) * pixelsPerSecond;
		let passes = Math.floor(distance / travel);

		if (passes > this.passes) {
			this.passes = passes;
			if (this.repeat === false || (typeof this.repeat == "number" && this.passes >= this.repeat)) {
				return false;
			}
		}

		let progress = distance - (passes * travel);
		let textX = (this.direction == V_NEWS_TICKER_DIR_LTR) ? boxLeft - this.textWidth + progress : boxRight - progress;

		// Only draw the characters that are fully inside the box
		let first = findFirstOffset(this.charOffsets, boxLeft - textX);
		let last = findLastOffset(this.charOffsets, boxRight - textX);
		if (last <= first) {
			return true;
		}

		let visibleText = this.text.substring(first, last);
		let textY = position.y - (this.textHeight / 2);
		this.font.render(visibleText, [textX + this.charOffsets[first], textY], game.width * 4, 0.0, 0.0, this.font.size, this.textColour, false, false, false, newsTickerTextShadow);
		return true;
	}
}

// ===========================================================================

exportFunction("create", create);
exportFunction("destroy", destroy);
exportFunction("destroyAll", destroyAll);
exportFunction("setText", setText);
exportFunction("exists", exists);

// ===========================================================================

addEventHandler("OnDrawnHUD", (event) => {
	for (let i = newsTickers.length - 1; i >= 0; i--) {
		if (!newsTickers[i].render()) {
			destroy(newsTickers[i].name);
		}
	}
});

// ===========================================================================

// Options arrive as a JSON string from the server
addNetworkHandler("v.newsTicker.create", (name, optionsJSON) => {
	let options = {};
	try {
		options = JSON.parse(optionsJSON) || {};
	} catch (error) {
		console.error(`[${thisResource.name}] Invalid options for news ticker ${name}: ${error}`);
		return;
	}
	create(name, options);
});

addNetworkHandler("v.newsTicker.destroy", (name) => {
	destroy(name);
});

addNetworkHandler("v.newsTicker.destroyAll", () => {
	destroyAll();
});

addNetworkHandler("v.newsTicker.setText", (name, text) => {
	setText(name, text);
});

// ===========================================================================

// options: { text, speed, position, size, textColour, backgroundColour, repeat, direction, fontName } (all optional)
function create(name, options) {
	// Same name replaces the existing ticker
	removeTicker(name);

	let newsTicker = new NewsTicker(name);
	newsTicker.update(options || {});
	newsTickers.push(newsTicker);
	newsTicker.start();
	log(`Created news ticker ${name}`);
}

// ===========================================================================

function destroy(name) {
	if (removeTicker(name)) {
		log(`Destroyed news ticker ${name}`);
	}
}

// ===========================================================================

function destroyAll() {
	newsTickers = [];
	log(`Destroyed all news tickers`);
}

// ===========================================================================

function setText(name, text) {
	let newsTicker = getTicker(name);
	if (newsTicker != null) {
		newsTicker.setText(text);
	}
}

// ===========================================================================

function exists(name) {
	return getTicker(name) != null;
}

// ===========================================================================

function getTicker(name) {
	let lowerName = String(name).toLowerCase();
	return newsTickers.find(newsTicker => newsTicker.name.toLowerCase() == lowerName) || null;
}

// ===========================================================================

function removeTicker(name) {
	let lowerName = String(name).toLowerCase();
	let index = newsTickers.findIndex(newsTicker => newsTicker.name.toLowerCase() == lowerName);
	if (index == -1) {
		return false;
	}

	newsTickers.splice(index, 1);
	return true;
}

// ===========================================================================

function getFont(fontName, textSize) {
	let key = `${fontName}|${textSize}`;
	if (typeof newsTickerFonts[key] == "undefined") {
		newsTickerFonts[key] = lucasFont.createDefaultFont(textSize, fontName);
		if (newsTickerFonts[key] == null) {
			console.error(`[${thisResource.name}] Could not create font ${fontName} (${textSize})`);
		}
	}
	return newsTickerFonts[key];
}

// ===========================================================================

function measureText(font, text) {
	return font.measure(text, game.width * 4, 0.0, 0.0, font.size, false, false);
}

// ===========================================================================

// First char index whose left edge is at or after minX
function findFirstOffset(offsets, minX) {
	let low = 0;
	let high = offsets.length - 1;
	while (low < high) {
		let mid = (low + high) >> 1;
		if (offsets[mid] >= minX) {
			high = mid;
		} else {
			low = mid + 1;
		}
	}
	return low;
}

// ===========================================================================

// Last char index whose left edge is at or before maxX (end of the visible substring)
function findLastOffset(offsets, maxX) {
	let low = 0;
	let high = offsets.length - 1;
	while (low < high) {
		let mid = (low + high + 1) >> 1;
		if (offsets[mid] <= maxX) {
			low = mid;
		} else {
			high = mid - 1;
		}
	}
	return low;
}

// ===========================================================================

function toVec2(value, fallback) {
	if (value == null) {
		value = fallback;
	}
	if (value instanceof Vec2) {
		return value;
	}
	if (Array.isArray(value)) {
		return new Vec2(value[0], value[1]);
	}
	return new Vec2(value.x, value.y);
}

// ===========================================================================

function log(message) {
	if (newsTickerLogging) {
		console.log(`[${thisResource.name}] ${message}`);
	}
}

// ===========================================================================
