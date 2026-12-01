import { Metadata } from "next";
import { BeAMemberPage } from "@/components/nsc/BeAMemberPage";

export const metadata: Metadata = {
  title: "Be a Member | Natural Sciences Club (NSC)",
  description:
    "Join Natural Sciences Club (NSC) and be part of a vibrant scientific community that creates, organizes, and makes an impact at the University of Saad Dahlab Blida 1.",
};

export default function BeAMemberPageRoute() {
  return <BeAMemberPage />;
}
