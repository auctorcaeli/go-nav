"use client";

// M0 验证页：证明 one-ip 的 React 组件可在 Next.js 16 + React 19 中编译与渲染。
import { LazyMount } from "@/components/m0-one-ip/lazy-mount";

export default function M0OneIpPortTestPage() {
	return (
		<main className="mx-auto flex min-h-dvh max-w-xl flex-col gap-4 p-8">
			<h1 className="text-2xl font-bold">M0 · one-ip 组件移植验证</h1>
			<p>源组件：one-ip src/components/lazy-mount.tsx</p>
			<LazyMount fallback={<p id="m0-fallback">fallback</p>}>
				<p id="m0-lazy-content">LazyMount OK</p>
			</LazyMount>
		</main>
	);
}
