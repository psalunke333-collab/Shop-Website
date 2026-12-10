import AudiencePage, { audienceMetadata } from "@/components/product/AudiencePage";

type Props = { params: Promise<{ sub?: string[] }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props) {
  return audienceMetadata("kids", (await params).sub);
}

export default async function Page({ params, searchParams }: Props) {
  return <AudiencePage audience="kids" sub={(await params).sub} searchParams={await searchParams} />;
}
