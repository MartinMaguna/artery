/** Estado 1 · Topografías de lo invisible: isolíneas de un campo procedural, más juntas y claras en los pliegues. */
export const TOPOGRAFIA = /* glsl */ `
float topografia(vec2 m, float d) {
  float v = campo(m) * curvas();
  vec2 g = vec2(dFdx(v), dFdy(v));
  float junto = length(g); // curvas por píxel
  float a = abs(fract(v - 0.5) - 0.5) / max(junto, 1e-4);
  float linea = 1.0 - smoothstep(0.25, 1.15, a);
  linea = mix(linea, 0.42, smoothstep(0.36, 0.7, junto)); // donde no entran, un gris parejo
  // La densidad relativa al tamaño del mapa marca el pliegue; la inclinación le da volumen
  float pendiente = junto * u_caja.w * u_caja.z / 700.0 * 30.0 / curvas();
  float luz = 0.5 + 0.5 * dot(g / max(junto, 1e-4), normalize(vec2(-0.6, 0.8)));
  float pliegue = smoothstep(0.07, 0.42, pendiente);
  float brillo = 0.2 + 0.24 * smoothstep(0.02, 0.12, pendiente) + 0.75 * pliegue * luz * luz;
  return linea * brillo + 0.03 + 0.16 * pliegue * luz * luz;
}`;
