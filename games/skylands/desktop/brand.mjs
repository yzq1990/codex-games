import { readFileSync, writeFileSync } from 'node:fs'
import { NtExecutable, NtExecutableResource, Resource, Data } from 'resedit'

// Rebrand only the pristine Electron distribution staged by build.py.
const [source, dest, version] = process.argv.slice(2)
const exe = NtExecutable.from(readFileSync(source), {ignoreCert: true})
const res = NtExecutableResource.from(exe)
const ico = Data.IconFile.from(readFileSync(new URL('./art/Skylands.ico', import.meta.url)))
const group = Resource.IconGroupEntry.fromEntries(res.entries)[0]
const info = Resource.VersionInfo.fromEntries(res.entries)[0]
if (!group || !info || exe.is32bit()) throw Error('Not the expected 64-bit Electron runtime')
Resource.IconGroupEntry.replaceIconsForResource(
  res.entries, group.id, group.lang, ico.icons.map(item => item.data)
)
for (const lang of info.getAllLanguagesForStringValues()) {
  info.setStringValues(lang, {
    ProductName: 'Skylands', FileDescription: '山河行 · 驿路疑云',
    InternalName: 'Skylands', OriginalFilename: 'Skylands.exe',
    CompanyName: '', LegalCopyright: 'See bundled notices',
  })
  info.setFileVersion(version, lang.lang)
  info.setProductVersion(version, lang.lang)
}
info.outputToResourceEntries(res.entries)
res.outputResource(exe)
const output = Buffer.from(exe.generate())
const check = NtExecutableResource.from(NtExecutable.from(output))
const tagged = Resource.VersionInfo.fromEntries(check.entries)[0]
if (!tagged.getAllLanguagesForStringValues().some(lang =>
  tagged.getStringValues(lang).ProductName === 'Skylands'
)) throw Error('Missing product information')
writeFileSync(dest,output,{flag:'wx'})
