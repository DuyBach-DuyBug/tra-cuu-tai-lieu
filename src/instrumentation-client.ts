import { batDauChuyenTrang } from "@/lib/cho";

export const onRouterTransitionStart = (url: string) => batDauChuyenTrang(url);
