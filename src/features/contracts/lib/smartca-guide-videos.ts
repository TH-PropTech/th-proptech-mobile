const BASE =
  'https://thproptech-bucket.s3.ap-southeast-1.amazonaws.com/apartments/guides/smartca'

export interface SmartCaGuideVideo {
  id: string
  title: string
  note: string
  src: string
}

/** Video do TH-PropTech quay: cùng một quy trình ký VNPT SmartCA trên điện thoại và trên web. */
export const SMARTCA_GUIDE_VIDEOS: readonly SmartCaGuideVideo[] = [
  {
    id: 'mobile',
    title: 'Ký trên điện thoại',
    note: 'Ký ngay trong ứng dụng TH-PropTech',
    src: `${BASE}/huong-dan-ky-so-mobile.mp4`,
  },
  {
    id: 'web',
    title: 'Ký trên web',
    note: 'Ký trên trang web, duyệt bằng điện thoại',
    src: `${BASE}/huong-dan-ky-so-web.mp4`,
  },
]

/** Trang HTML tối giản để WebView phát một file mp4. */
export const buildVideoHtml = (src: string): string =>
  `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%;background:#000}video{width:100%;height:100%;object-fit:contain}</style></head><body><video src="${src}" controls autoplay playsinline></video></body></html>`
