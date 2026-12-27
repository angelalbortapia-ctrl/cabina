// Codificador IMA ADPCM de 4 bits que busca la mejor secuencia (haz de 48 caminos) y esconde el ruido debajo de la voz.
// El que lee es el mismo de siempre (abreAdpcm en voces.js). gcc -O3 -march=native -shared -fPIC -o adpcm.so adpcm.c -lm
#include <math.h>
#include <stdlib.h>
#include <string.h>
#define B 48
#define O 12
static const int S[89]={7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767},I[8]={-1,-1,-1,-1,2,4,6,8};
typedef struct{int p,k;double c;float e[O];}N;
typedef struct{double c;int f,q,p,k;double e;}C;
static int cmp(const void*a,const void*b){double d=((C*)a)->c-((C*)b)->c;return d<0?-1:d>0;}
void cod(const float*x,int n,double g,unsigned char*o){N a[B],b[B];int m=1;unsigned char*F=malloc((size_t)n*B),*Q=malloc((size_t)n*B);memset(a,0,sizeof a);double w[O+1];static C c[B*16];
 for(int i=0;i<n;i++){ if(i%240==0){int L=600,s=i-180;double r[O+1]={0},v[L];for(int j=0;j<L;j++){int t=s+j;v[j]=(t>=0&&t<n?x[t]:0)*(.5-.5*cos(2*M_PI*j/L));}for(int k=0;k<=O;k++)for(int j=k;j<L;j++)r[k]+=v[j]*v[j-k];r[0]=r[0]*1.0005+100;double A[O+1]={1},E=r[0];for(int k=1;k<=O;k++){double s2=r[k];for(int j=1;j<k;j++)s2+=A[j]*r[k-j];double q=-s2/E,T[O+1];memcpy(T,A,sizeof T);for(int j=1;j<k;j++)A[j]=T[j]+q*T[k-j];A[k]=q;E*=1-q*q;}double z=1;for(int k=0;k<=O;k++){w[k]=A[k]*z;z*=g;}}
  int t=0;for(int h=0;h<m;h++){double z=0;for(int k=0;k<O;k++)z+=w[k+1]*a[h].e[k];int s=S[a[h].k];double d0=x[i]-a[h].p;int neg=d0<0,mg=(int)(fabs(d0)*4/s);if(mg>7)mg=7;for(int dq=-2;dq<=2;dq++){int q=mg+dq,sg=neg;if(q<0){q=-q-1;sg=!neg;}if(q>7)continue;int d=s>>3;if(q&4)d+=s;if(q&2)d+=s>>1;if(q&1)d+=s>>2;int p=a[h].p+(sg?-d:d);if(p>32767)p=32767;if(p<-32768)p=-32768;double e=p-x[i],y=e+z;int k=a[h].k+I[q];if(k<0)k=0;if(k>88)k=88;c[t++]=(C){a[h].c+y*y,h,q|sg<<3,p,k,e};}}
  qsort(c,t,sizeof(C),cmp);int u=0;for(int j=0;j<t&&u<B;j++){int ya=0;for(int h=0;h<u;h++)if(b[h].p==c[j].p&&b[h].k==c[j].k){ya=1;break;}if(ya)continue;N*q=&b[u];q->p=c[j].p;q->k=c[j].k;q->c=c[j].c;q->e[0]=c[j].e;memcpy(q->e+1,a[c[j].f].e,sizeof(float)*(O-1));F[(size_t)i*B+u]=c[j].f;Q[(size_t)i*B+u]=c[j].q;u++;}
  double c0=b[0].c;for(int h=0;h<u;h++)b[h].c-=c0;memcpy(a,b,sizeof a);m=u;}
 int h=0;memset(o,0,n/2);for(int i=n-1;i>=0;i--){int q=Q[(size_t)i*B+h];if(i/2<n/2)o[i>>1]|=i&1?q<<4:q;h=F[(size_t)i*B+h];}free(F);free(Q);}
