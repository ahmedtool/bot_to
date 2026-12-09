/** شعار المكتب: ميزان مرسوم في /app-icon (ما يعتمد على أي رابط خارجي). */
export const LOGO_URL = "/app-icon?size=192";

export function logoAt(size: number) {
  return `/app-icon?size=${size >= 400 ? 512 : size >= 190 ? 192 : 180}`;
}
