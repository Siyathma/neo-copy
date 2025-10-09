// Custom image loader that serves images as-is without optimization
export default function imageLoader({ src }: { src: string }) {
  return src;
}
