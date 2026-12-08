# v-news-ticker

Easy scrolling news tickers (marquees) for GTAC/MafiaC!
Create as many as you want, place and size them anywhere on screen, and scroll them once, a set number of times, or forever. Works in any resource, both clientside and serverside.

## Download
https://github.com/VortrexFTW/v-news-ticker

## Syntax
*Use in any resource with [resource exports](https://wiki.gtaconnected.com/resource.exports).*

Serverside (pass `null` as client to show it to everyone):
```
create(Client client, String name, Object options);

setText(Client client, String name, String text);

destroy(Client client, String name);

destroyAll(Client client);
```

Clientside:
```
create(String name, Object options);

setText(String name, String text);

destroy(String name);

destroyAll();

exists(String name);
```

## Args
* Name: Anything you want, used as a reference to change the text or destroy the ticker. Creating a ticker with a name that already exists replaces it.
* Options: An object with any of the options below. Every option is optional, anything left out uses the default from the config at the top of `client.js`.

## Options
* text: The text to scroll. One line only.
* speed: How fast the text scrolls, in percent of the screen width per second. Default `10`.
* position: Centre of the ticker box as a percentage of screen width/height. Example: `[50, 97]` is centered horizontally and 97 percent down the screen (default).
* size: Same as position, but the size of the box. Still uses screen size percentage. `[100, 4]` is the full width of the screen and 4 percent of its height (default).
* textColour: The text colour, [toColour](https://wiki.gtaconnected.com/toColour) or one of the built-in consts, i.e. `COLOUR_WHITE` (default white).
* backgroundColour: The box colour, same as textColour (default semi-transparent black).
* repeat: `true` loops forever (default), `false` scrolls once, or a number to scroll that many times. The ticker destroys itself when it's done.
* direction: `0` scrolls right to left (default), `1` scrolls left to right.
* fontName: Font to use. Default `"Arial"`.

Position and size can be a Vec2, an array, or an object with `x` and `y`.
The font size scales with the box height (`newsTickerTextSizeScale` in `client.js`).
Colour codes in the text are not supported.

## Example (JavaScript, serverside)
```js
addCommandHandler("news", function(command, params, client) {
	findResourceByName("v-news-ticker").exports.create(null, "news", { text: params, speed: 15 });
});

addCommandHandler("stopnews", function(command, params, client) {
	findResourceByName("v-news-ticker").exports.destroy(null, "news");
});
```

## Example (JavaScript, clientside)
```js
findResourceByName("v-news-ticker").exports.create("welcome", {
	text: "Welcome to the server!",
	position: [50, 3],
	size: [60, 3],
	textColour: COLOUR_YELLOW,
	repeat: 2,
	direction: 1,
});
```
