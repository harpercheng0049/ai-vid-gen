import "server-only";

const styles = Object.freeze({
  Realistic: "Photorealistic cinematic photography, natural materials and textures, believable proportions, physically realistic lighting and shadows, fine photographic detail. Avoid illustration or cartoon rendering.",
  Cartoon: "Stylized 3D animated feature-film artwork, rounded expressive characters, appealing exaggerated proportions, rich colors, soft cinematic lighting, polished animation materials. The entire environment shares this animated look. Avoid live-action photography.",
  Comic: "Hand-drawn comic-book illustration, bold ink outlines, cel shading, dramatic graphic shapes, saturated colors and halftone texture. One full-frame illustration without panels, speech bubbles or lettering. Avoid photographic or 3D rendering.",
  WaterColor: "Hand-painted watercolor on textured paper, translucent pigment washes, soft bleeding edges, delicate brushwork, airy colors and visible paper grain. Apply the watercolor treatment throughout the scene. Avoid photographic or glossy 3D rendering.",
  GTA: "Stylized urban video-game promotional illustration, bold black contours, angular shapes, saturated colors, dramatic cel-shaded highlights and graphic painted textures. Avoid photographic rendering, game UI, logos or lettering.",
});

export function visualStyleDescription(style) {
  if (!Object.hasOwn(styles, style)) throw new Error("Unsupported visual style.");
  return styles[style];
}

export function styledImagePrompt(scenePrompt, style) {
  return `Visual style: ${visualStyleDescription(style)}\nScene: ${scenePrompt}\nKeep this visual treatment across the whole image. Portrait composition, centered subjects, no text or watermark.`;
}
