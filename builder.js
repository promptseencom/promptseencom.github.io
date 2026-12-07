// Prompt Seen — client-side prompt builder
(function () {
  "use strict";

  var SUBJECT = {
    girl: "the woman",
    boy: "the man",
    couple: "the couple",
    pet: "the pet",
    product: "the product"
  };

  var IDENTITY = {
    girl: "Keep her exact face, facial structure, skin tone, hair colour and hairstyle unchanged.",
    boy: "Keep his exact face, jawline, beard shape, skin tone and hairstyle unchanged.",
    couple: "Keep both faces exactly as provided, including facial features, skin tones and hair.",
    pet: "Preserve the exact breed, coat pattern, markings, eye colour and face shape.",
    product: "Preserve the exact product shape, proportions, label text, colour and material finish."
  };

  var STYLE = {
    photoreal: "Photorealistic editorial photography with natural skin texture, visible pores and true-to-life colour. No plastic smoothing, no beauty-filter look.",
    cinematic: "Cinematic film still: teal-leaning shadows, warm amber highlights, soft highlight roll-off, subtle halation, fine 35mm grain, anamorphic feel.",
    pixar: "3D animated-movie character in the style of a modern Pixar film: large expressive eyes, slightly exaggerated proportions, smooth rounded features, soft subsurface skin shading, clean shapes.",
    anime: "High-quality modern anime illustration: clean line art, cel shading with soft gradients, large detailed eyes with highlights, stylised hair with defined strands, softly painted background.",
    ghibli: "Hand-painted animated film still inspired by Studio Ghibli: soft cel-shaded character, lush watercolour background, visible paper grain, warm nostalgic palette.",
    vintage: "1990s colour negative print emulation: warm magenta highlights, lifted green-tinted shadows, soft focus with gentle halation, fine visible grain, mild vignette, lower contrast."
  };

  var SETTING = {
    alley: "a narrow sunlit European alley with stone walls and climbing vines",
    rooftop: "a city rooftop at dusk with a soft grey sky and a distant skyline",
    forest: "a snowy pine forest in late afternoon light with mist between the trees",
    studio: "a seamless studio backdrop with a clean gradient and no props",
    pandal: "a festival pandal with marigold garlands, red and white drapes and warm string lights",
    beach: "an open beach at golden hour with wet sand and a low horizon",
    library: "a heritage library with dark wood panelling, leather-bound books and a tall window"
  };

  var LIGHT = {
    window: "Soft diffused window light from camera left at 45 degrees, gentle shadow falloff, clear catchlights in the eyes.",
    golden: "Warm low sun behind the subject creating a glowing rim light on the hair and shoulders, soft bounce fill from the ground, light atmospheric haze and a gentle lens flare at the frame edge.",
    hard: "Hard key light from camera right at 30 degrees, deep shadows on the left side of the face, cool rim light separating the subject from the background.",
    studio: "Three-point studio lighting: large softbox key at 45 degrees camera left, white fill card on the right, soft rim light from behind.",
    tungsten: "Warm tungsten practical lights as the key, golden bokeh in the background, soft fill so the eyes stay bright, gentle amber glow on the skin."
  };

  var LENS = {
    "85": "Shot on an 85mm lens at f/2",
    "50": "Shot on a 50mm lens at f/2",
    "35": "Shot on a 35mm lens at f/4",
    "macro": "Shot on a 100mm macro lens at f/8, sharp focus across the whole subject"
  };

  var CROP = {
    "4:5": "Vertical 4:5 crop.",
    "1:1": "Square 1:1 crop.",
    "9:16": "Vertical 9:16 crop with clean negative space at the top and bottom for text overlays.",
    "3:2": "Horizontal 3:2 crop."
  };

  function val(id) { var el = document.getElementById(id); return el ? el.value : ""; }

  function build() {
    var s = val("b-subject"), st = val("b-style"), se = val("b-setting"), li = val("b-light"), le = val("b-lens"), cr = val("b-crop");
    if (!s) return;
    var parts = [];
    parts.push("Edit the uploaded photo of " + SUBJECT[s] + ". " + IDENTITY[s]);
    parts.push("Scene: place the subject in " + SETTING[se] + ".");
    parts.push("Light: " + LIGHT[li]);
    parts.push("Style: " + STYLE[st]);
    parts.push(LENS[le] + ", shallow depth of field, both the subject and the immediate background in focus.");
    parts.push(CROP[cr]);
    parts.push("Ultra-detailed, high resolution, no text, no watermark, no logos.");
    var pre = document.getElementById("prompt");
    if (pre) pre.textContent = parts.join(" ");
  }

  ["b-subject", "b-style", "b-setting", "b-light", "b-lens", "b-crop"].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.addEventListener("change", build);
  });
  build();
})();
