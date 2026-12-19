// qrcode 1.5.x 自带 CJS 实现但未发布类型声明，这里补一份最小声明，
// 避免额外安装 @types/qrcode。
declare module "qrcode" {
	export type QRErrorCorrectionLevel = "L" | "M" | "Q" | "H";

	export interface QRCodeOptions {
		errorCorrectionLevel?: QRErrorCorrectionLevel;
		margin?: number;
		width?: number;
		scale?: number;
		color?: { dark?: string; light?: string };
	}

	export interface QRCodeSVGOptions extends QRCodeOptions {
		type?: "svg";
	}

	export interface QRCodeDataURLOptions extends QRCodeOptions {
		type?: "image/png" | "image/jpeg" | "image/webp";
	}

	interface QRCodeStatic {
		toCanvas(
			text: string,
			options?: QRCodeOptions,
		): Promise<HTMLCanvasElement>;
		toDataURL(text: string, options?: QRCodeDataURLOptions): Promise<string>;
		toString(text: string, options?: QRCodeSVGOptions): Promise<string>;
		create(text: string, options?: QRCodeOptions): unknown;
	}

	const QRCode: QRCodeStatic;
	export default QRCode;
}
