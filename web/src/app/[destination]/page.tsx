import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DestinationInterface } from "@/components/spatial/DestinationInterface";
import { destinations, getDestination } from "@/data/destinations";

export function generateStaticParams() {
  return destinations.map(({ slug }) => ({ destination: slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ destination: string }> }): Promise<Metadata> {
  const { destination: slug } = await params;
  const destination = getDestination(slug);
  return destination ? { title: `${destination.label} | jacxiLabs`, description: destination.summary } : {};
}

export default async function DestinationRoute({ params }: { params: Promise<{ destination: string }> }) {
  const { destination: slug } = await params;
  const destination = getDestination(slug);
  if (!destination) notFound();
  return <DestinationInterface destination={destination} />;
}
