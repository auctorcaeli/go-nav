import { IpNav } from "@/components/ip/ip-nav";

export default function IpLayout({ children }: { children: React.ReactNode }) {
	return (
		<div>
			<IpNav />
			{children}
		</div>
	);
}
