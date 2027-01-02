cd "$(dirname "$0")/.."; F="-DNDEBUG -DBASISD_SUPPORT_KTX2=1 -DBASISD_SUPPORT_KTX2_ZSTD=1 -DBASISD_SUPPORT_UASTC_HDR=1 -DBASISD_SUPPORT_UASTC=1 -DBASISD_SUPPORT_XUASTC=1 -DBASISD_SUPPORT_BC7=1 -DBASISD_SUPPORT_ATC=0 -DBASISD_SUPPORT_PVRTC1=0 -DBASISD_SUPPORT_PVRTC2=0 -DBASISD_SUPPORT_FXT1=0 -DBASISD_SUPPORT_ETC2_EAC_RG11=0 -DBASISD_SUPPORT_ETC2_EAC_A8=0 -DBASISD_SUPPORT_ASTC_HIGHER_OPAQUE_QUALITY=0 $EXTRA"
Z="v/bin/python -m ziglang"; O=${O:--Oz}
$Z cc -target wasm32-wasi $O -c basis_universal/zstd/zstddeclib.c -o tc/z.o || exit 1
$Z c++ -target wasm32-wasi $O -std=c++17 -fno-exceptions -fno-rtti -fno-strict-aliasing -flto $F -Ibasis_universal/transcoder -mexec-model=reactor tc/tc.cpp basis_universal/transcoder/basisu_transcoder.cpp tc/z.o -o tc/tc.wasm -Wl,--strip-all -Wl,--gc-sections -Wl,-z,stack-size=1048576 || exit 1
ls -la tc/tc.wasm; gzip -9c tc/tc.wasm | wc -c
