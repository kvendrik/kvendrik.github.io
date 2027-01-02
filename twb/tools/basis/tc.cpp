// the part of Basis Universal that the game needs: a KTX2 file with XUASTC pictures -> ASTC (same block size), BC7, BC5 or plain RGBA
#include <stdlib.h>
#include "basisu_transcoder.h"
using namespace basist;
#define X(n) __attribute__((export_name(#n))) extern "C"
X(init) void init(){basisu_transcoder_init();}
X(take) void* take(size_t n){return malloc(n);}
X(give) void give(void*p){free(p);}
X(open_) ktx2_transcoder* open_(void*p,uint32_t n){auto*t=new ktx2_transcoder();if(!t->init(p,n)||!t->start_transcoding()){delete t;return 0;}return t;}
X(close_) void close_(ktx2_transcoder*t){delete t;}
X(info) uint32_t info(ktx2_transcoder*t,int k){switch(k){case 0:return t->get_width();case 1:return t->get_height();case 2:return t->get_levels();case 3:return t->get_block_width();case 4:return t->get_block_height();case 5:return t->get_has_alpha();}return 0;}
X(size) uint32_t size(ktx2_transcoder*t,uint32_t l,uint32_t f){ktx2_image_level_info i;if(!t->get_image_level_info(i,l,0,0))return 0;return basis_compute_transcoded_image_size_in_bytes((transcoder_texture_format)f,i.m_orig_width,i.m_orig_height);}
X(go) uint32_t go(ktx2_transcoder*t,uint32_t l,uint32_t f,void*o,uint32_t bytes,uint32_t flags,int c0,int c1){auto F=(transcoder_texture_format)f;return t->transcode_image_level(l,0,0,o,bytes/basis_get_bytes_per_block_or_pixel(F),F,flags,0,0,c0,c1);}
