/** Original, deterministic pixel-art sheet: six frames per pose, same 224px cells and pivot
 * as the desert manifest. Composed once on load, not every game frame. */
export function pharaohSheet(): HTMLCanvasElement {
  const sheet = document.createElement('canvas')
  sheet.width = 224 * 6; sheet.height = 224 * 4
  const out = sheet.getContext('2d')
  if (!out) throw new Error('Pharaoh sheet canvas unavailable')
  out.imageSmoothingEnabled = false
  const frame = document.createElement('canvas')
  frame.width = frame.height = 112
  const g = frame.getContext('2d')
  if (!g) throw new Error('Pharaoh frame canvas unavailable')
  const ink = '#20192c', shadow = '#352338', gold = '#c68b38', light = '#f9d982',
    bright = '#fff0b0', darkGold = '#87502b', blue = '#16486a', teal = '#2c91a0',
    cyan = '#8af0dc', cloth = '#e0cfad', clothDark = '#97858a', purple = '#543553'
  const poly = (color: string, ...p: number[]) => {
    g.fillStyle = color; g.beginPath(); g.moveTo(p[0]!, p[1]!)
    for (let i=2;i<p.length;i+=2) g.lineTo(p[i]!,p[i+1]!)
    g.closePath(); g.fill()
  }
  const rect = (color: string, x: number,y: number,w: number,h: number) => {
    g.fillStyle=color; g.fillRect(x,y,w,h)
  }
  const line = (color: string,w: number,...p: number[]) => {
    g.strokeStyle=color;g.lineWidth=w;g.lineJoin='miter';g.beginPath();g.moveTo(p[0]!,p[1]!)
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i]!,p[i+1]!)
    g.stroke()
  }
  const diamond=(x:number,y:number,r:number,color:string)=>poly(color,x,y-r,x+r,y,x,y+r,x-r,y)
  const disc=(color:string,x:number,y:number,r:number)=>{
    g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()
  }
  function boot(x:number,y:number,k:number,back:boolean) {
    const end=x+k
    poly(ink,x-5,y-2,x+7,y-2,end+6,84,end+12,87,end+12,90,end-8,90,end-9,86)
    poly(back?darkGold:gold,x-3,y,x+5,y,end+4,84,end-5,85)
    poly(back?gold:light,end-5,84,end+4,83,end+10,87,end+9,88,end-6,88)
    line(ink,1,x-3,y+3,x+5,y+5)
    line(darkGold,2,end-4,83,end+4,82)
  }
  for(let pose=0;pose<4;pose++) for(let i=0;i<6;i++) {
    g.clearRect(0,0,112,112)
    const wave=[0,1,1,0,-1,-1][i]!, stride=pose===1?[0,5,8,0,-5,-8][i]!:0
    const cast=pose===2?[0,2,7,10,5,1][i]!:0
    const fall=pose===3?[0,1,4,9,16,23][i]!:0
    g.save()
    if(pose===3){g.translate(56-fall*.45,88-fall*.2);g.rotate([0,.06,.17,.33,.62,.94][i]!);g.scale(1-fall*.013,1-fall*.013);g.translate(-56,-88+fall*.2)}
    // Long split royal cloak: dark silhouette, stepped gold hem, distinct fabric folds.
    poly(ink,43,33,66,34,72,48,69,67,81,79,63,82,49,78,32,85,11,82,17,75,8,71,22,65,29,53)
    poly(purple,43,36,64,36,68,48,65,66,75,78,63,79,48,75,32,82,16,80,22,74,14,71,25,66,32,52)
    poly('#80506b',42,40,47,45,38,64,22,76,34,78,49,68,55,47)
    poly(shadow,53,44,58,43,59,68,64,78,48,75,33,80,46,66)
    line(gold,2,15,71,24,74,18,79,32,82,49,76,62,80,75,78)
    line(light,1,23,76,33,79,48,73)
    // Legs move independently; silhouette and fixed floor stay consistent across the walk.
    boot(53,66,-stride,true); boot(66,66,stride,false)
    // Layered linen kilt, blue central panel, gilded belt.
    poly(ink,46,52,68,51,77,76,69,80,58,75,45,81,38,77)
    poly(clothDark,48,55,66,54,73,75,69,77,58,72,45,78,41,76)
    poly(cloth,50,56,55,57,51,74,44,77,45,72)
    poly('#f5e1bc',60,56,65,56,69,75,65,76,60,71)
    poly(blue,55,55,62,55,65,74,60,78,55,74)
    line(gold,2,55,57,55,73,60,76,64,73,62,57)
    diamond(60,69,2,cyan)
    poly(ink,45,35,66,33,71,44,66,55,46,55,40,44)
    poly(blue,47,37,64,36,67,44,64,52,47,52,44,44)
    poly(teal,51,38,58,38,55,50,49,50)
    poly(darkGold,44,51,67,51,66,57,47,58)
    rect(light,47,51,18,2);diamond(58,54,4,ink);diamond(58,54,2,cyan)
    // Rear arm and gauntlet.
    poly(ink,43,36,33,39,29,49,38,57,44,52,39,47,47,43)
    poly(gold,42,38,35,41,33,48,39,53,42,51,37,46,45,42)
    line(light,2,35,43,33,48,39,52)
    // Broad royal collar with alternating inlays.
    poly(ink,44,30,66,29,74,37,68,45,56,49,43,44,37,37)
    poly(darkGold,44,32,65,31,71,37,66,43,56,46,44,42,40,37)
    poly(light,44,33,65,32,68,37,63,41,56,43,47,40,43,36)
    for(let j=0;j<5;j++)diamond(46+j*5,37+Math.min(j,4-j)*2,2,j%2?teal:blue)
    diamond(56,44,2,cyan)
    // Nemes and crown, profile faces east. Clear dark outline instead of a white halo.
    const headY=pose===1?-Math.abs(wave):wave
    g.save();g.translate(0,headY)
    poly(ink,40,15,46,8,65,7,74,14,78,25,74,34,77,39,64,40,56,33,43,40,33,36,37,26)
    poly(blue,42,16,48,10,64,10,71,15,74,24,70,34,73,37,65,37,57,30,43,37,37,35,40,26)
    for(let j=0;j<4;j++)line(gold,2,42,17+j*4,48,19+j*4,45,32+j)
    line(light,2,43,15,48,11,64,11,70,16)
    poly(darkGold,55,16,69,17,71,22,77,25,73,28,72,33,65,36,59,31,55,26)
    poly(gold,57,17,68,18,69,23,74,25,70,27,70,32,65,34,60,30,57,25)
    poly(light,59,18,66,19,66,23,60,24,59,28,62,30,60,29)
    rect(ink,64,23,7,3);rect(cyan,66,23,3,1);rect(ink,69,30,3,1)
    poly(ink,65,33,70,33,67,40,63,39);line(gold,1,67,34,65,38)
    // Upright uraeus and lapis circlet.
    poly(ink,48,13,51,5,55,2,59,5,60,13,68,16,67,19,48,17)
    poly(gold,50,13,53,6,55,4,57,6,58,14,66,16,65,17,51,16)
    rect(light,54,6,2,6);diamond(55,14,2,cyan)
    g.restore()
    // Forearm, golden bracer and actual staff articulation during attacks.
    const hx=78+Math.round(cast*.5),hy=46-Math.round(cast*.2)
    poly(ink,67,37,73,37,hx+3,hy-3,hx+5,hy+4,71,51,65,47)
    poly(gold,68,39,72,39,hx+1,hy-1,hx+2,hy+3,72,49,67,46)
    line(light,2,69,40,74,43,hx,hy)
    g.save();g.translate(hx,hy);g.rotate(cast*.044+(pose===3?fall*.012:0))
    line(ink,5,0,-24,0,40);line(darkGold,3,0,-24,0,40);line(light,1,-1,-23,-1,39)
    poly(ink,-2,-25,-10,-30,-12,-39,-7,-43,-5,-37,0,-40,5,-37,7,-43,12,-39,10,-30,2,-25)
    poly(gold,-1,-27,-8,-31,-10,-38,-7,-40,-5,-35,0,-38,5,-35,7,-40,10,-38,8,-31,1,-27)
    disc(ink,0,-35,7);disc(darkGold,0,-35,6);disc(cast>4?bright:teal,0,-35,4);disc(cast>4?light:cyan,-1,-36,2)
    line(light,1,-8,-37,-6,-32,-2,-30);line(light,1,8,-37,6,-32,2,-30)
    g.restore()
    rect(ink,hx-3,hy-2,7,5);rect(light,hx-2,hy-1,4,3)
    g.restore()
    // Death keeps the same body, then fades into a small gold dust trail.
    if(pose===3 && i>=3) {
      g.save();g.globalCompositeOperation='destination-out';g.globalAlpha=(i-2)*.14;g.fillRect(0,0,112,112);g.restore()
      for(let j=0;j<8;j++){const x=37+(j*13)%44,y=83-(j*7+i*3)%23;rect(j%2?gold:light,x,y,1+(j%2),1)}
    }
    out.drawImage(frame,i*224,pose*224,224,224)
  }
  return sheet
}
