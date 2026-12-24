"""Moonlit relief for the globe, from NASA Visible Earth (public domain): GEBCO topography, Blue Marble land colour, cloud cover."""
import numpy as np, cv2, os
D='/tmp/d/'; O=os.path.dirname(os.path.abspath(__file__))+'/../world/img/'
H=cv2.imread(D+'gebco.png',0); A=cv2.imread(D+'fe/src/assets/Albedo.jpg'); print(H.shape,A.shape)
def shade(h,lat0,lat1,z,blur):
    h=h.astype(np.float32); h=cv2.GaussianBlur(h,(0,0),blur); r,c=h.shape; lat=np.linspace(lat1,lat0,r,dtype=np.float32)[:,None]
    gx=cv2.Sobel(h,cv2.CV_32F,1,0,ksize=3)/8/np.maximum(.25,np.cos(np.radians(lat))); gy=cv2.Sobel(h,cv2.CV_32F,0,1,ksize=3)/8
    def one(az,el): a,e=np.radians(az),np.radians(el); n=np.sqrt(1+(gx*z)**2+(gy*z)**2); return (-gx*z*np.sin(a)*np.cos(e)+gy*z*np.cos(a)*np.cos(e)+np.sin(e))/n
    s=.62*one(315,38)+.23*one(270,45)+.15*one(20,50); wide=cv2.GaussianBlur(h,(0,0),14); return s, np.clip((h-wide)*.012,-.18,.22)          # light, and height above the surroundings
def paint(h,alb,lat0,lat1,z,blur):
    s,ao=shade(h,lat0,lat1,z,blur); alb=alb.astype(np.float32)/255; lum=alb.mean(2,keepdims=True); sea=(((h<1)&(alb[...,0]>alb[...,2]*1.05))|((alb[...,0]>alb[...,2]*1.9)&(alb[...,0]>alb[...,1]*1.25)&(alb[...,2]<.24))).astype(np.float32); sea=cv2.GaussianBlur(sea,(0,0),.7)[...,None]
    land=(.70*lum+.30*alb)**.72; land=land*np.array([1.30,1.03,.82],np.float32)                      # BGR, a cool moon
    k=np.clip((s-.36)*2.0+.55+ao,.05,1.9)[...,None]; land=land*k*.46+.008
    snow=np.clip((lum-.72)*3,0,1); land=land*(1-.35*snow)
    ocean=np.array([.050,.030,.016],np.float32)*(1+.0*k); return np.clip(land*(1-sea)+ocean*sea,0,1),sea
def put(img,name,q): cv2.imwrite(O+name,(np.clip(img,0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q]); print(name,img.shape,os.path.getsize(O+name)//1024,'KB')
W=8192; h=cv2.resize(H,(W,W//2),interpolation=cv2.INTER_AREA); a=A if A.shape[1]==W else cv2.resize(A,(W,W//2)); im,sea=paint(h,a,-90,90,.55,.8); put(im,'earth.webp',82)
# the United States again, 2.6 times sharper
L0,L1,B0,B1=-128,-64,23,51; S=21600; cx=lambda l:int((l+180)/360*S); cy=lambda b:int((90-b)/180*S/2); hu=H[cy(B1):cy(B0),cx(L0):cx(L1)]; s8=8192; au=A[int((90-B1)/180*s8/2):int((90-B0)/180*s8/2),int((L0+180)/360*s8):int((L1+180)/360*s8)]
hu=cv2.resize(hu,(4096,int(4096*hu.shape[0]/hu.shape[1])),interpolation=cv2.INTER_CUBIC); au=cv2.resize(au,(hu.shape[1],hu.shape[0]),interpolation=cv2.INTER_CUBIC); im2,_=paint(hu,au,B0,B1,.40,1.5); put(im2,'us.webp',84)
c=cv2.imread(D+'fe/src/assets/Clouds.png',0); c=cv2.resize(c,(2048,1024),interpolation=cv2.INTER_AREA); cv2.imwrite(O+'clouds.webp',c,[cv2.IMWRITE_WEBP_QUALITY,60]); print('clouds',os.path.getsize(O+'clouds.webp')//1024)
cv2.imwrite('/tmp/w/e1.jpg',cv2.resize((im*255).astype(np.uint8),(1600,800))); cv2.imwrite('/tmp/w/e2.jpg',cv2.resize((im2*255).astype(np.uint8),(1600,int(1600*im2.shape[0]/im2.shape[1]))))
