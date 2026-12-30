// Healthy means: the first page comes, and so does the first of its scripts.
const site = "http://127.0.0.1:3000"
const read = async (address) => {
  const answer = await fetch(site + address, { signal: AbortSignal.timeout(8000) })
  if (!answer.ok) throw new Error(`${address} answered ${answer.status}`)
  return answer.text()
}
const script = /\/_next\/static\/[^"\\]+\.js/.exec(await read("/"))?.[0]
if (!script) throw new Error("The first page has no script")
await read(script)
