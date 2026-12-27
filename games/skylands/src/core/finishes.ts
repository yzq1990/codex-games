import * as T from 'three'

// Continuous world-space grain keeps adjacent ground tiles seamless.
export function finishes() {
  const material = new T.MeshStandardMaterial({ roughness: 0.91 })
  material.onBeforeCompile = (shader) => {
    const vary = 'varying vec3 vSite; varying vec3 vSpan;\n'
    shader.vertexShader =
      vary +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
 #include <begin_vertex>
 vSite=(instanceMatrix*vec4(position,1.)).xyz;
 vSpan=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 `,
      )
    shader.fragmentShader =
      vary +
      `
 float hash21(vec2 p){
 vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
 a+=dot(a,a.yzx+33.33);
 return fract((a.x+a.y)*a.z);
 }
 float grain(vec2 p){
 vec2 u=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash21(u),hash21(u+vec2(1,0)),f.x),mix(hash21(u+vec2(0,1)),hash21(u+1.),f.x),f.y);
 }
 ` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
 #include <color_fragment>
 vec2 p=vSite.xz+vec2(.71,1.13)*vSite.y;
 float fine=grain(p*29.);
 float mid=grain(p*3.7);
 float broad=grain(p*.38);
 vec3 c=diffuseColor.rgb;
 bool tile=abs(vSpan.x-3.162)<.01 && abs(vSpan.y-.5)<.01;
 if(tile && c.g>c.r && c.g>c.b*1.32){
  float patches=grain(p*.12)*.44+broad*.32+mid*.15+fine*.09;
  c=mix(vec3(.035,.084,.041),vec3(.38,.47,.145),smoothstep(.25,.78,patches));
  c*=.76+.44*fine;
 }else if(tile && (c.r>c.g || (c.g>c.r && c.b>0.22)) || vSpan.y<.24 && c.b>.25 && c.r>.29){
  vec2 uv=p*vec2(.82,1.55);uv.x+=.5*mod(floor(uv.y),2.);
  vec2 edge=abs(fract(uv)-.5);
  c*= (.69+.23*hash21(floor(uv))+.18*fine+.09*mid)*(1.-.33*smoothstep(.46,.5,max(edge.x,edge.y)));
 }else if(c.r>c.g*1.9){
  c*=.69+.21*grain(p*vec2(21.,1.7)+broad)+.16*fine;
 }else{
  c*=.64+.25*mid+.18*fine+.15*broad;
 }
 diffuseColor.rgb=c;
 `,
      )
  }
  return material
}
