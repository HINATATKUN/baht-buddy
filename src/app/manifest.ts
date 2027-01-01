import { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "baht-buddy",
    short_name: "baht-buddy",
    description: "อะไรดีคิมก็ว่าดี — เพื่อนคู่กระเป๋า คุมงบทุกวัน เก็บเงินถึงเป้า",
    start_url: "/",
    display: "standalone",
    background_color: "#FFF6F5",
    theme_color: "#F79489",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
