import json, numpy as np, os
NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}; CT={5126:np.float32,5125:np.uint32,5123:np.uint16,5121:np.uint8}
def load(d,id):
    g=json.load(open(f'{d}/{id}.gltf')); bins=[open(f'{d}/{b["uri"]}','rb').read() for b in g['buffers']]
    def rd(i):
        a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]; n=NC[a['type']]; t=np.dtype(CT[a['componentType']])
        st=v.get('byteStride',n*t.itemsize); off=v.get('byteOffset',0)+a.get('byteOffset',0)
        raw=np.frombuffer(bins[v['buffer']],dtype=np.uint8,count=st*(a['count']-1)+n*t.itemsize,offset=off)
        return np.lib.stride_tricks.as_strided(raw.view(t) if st==n*t.itemsize else np.frombuffer(raw.tobytes()+b'\0'*(st-n*t.itemsize),dtype=t),shape=(a['count'],n),strides=(st,t.itemsize)).copy() if st!=n*t.itemsize else raw.view(t).reshape(-1,n).copy()
    return g, rd
