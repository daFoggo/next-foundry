import { Doc, docMetadata, docParams, type DocParams } from "@/components/doc"

type Props = { params: DocParams }

export const generateStaticParams = () => docParams("en")

export const generateMetadata = ({ params }: Props) => docMetadata(params, "en")

export default function Page({ params }: Props) {
  return <Doc params={params} locale="en" />
}
