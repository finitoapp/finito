// A font file's URL, as the head preloads it (next.config.ts emits it).
declare module "*.woff2?url" {
  const url: string
  export default url
}
