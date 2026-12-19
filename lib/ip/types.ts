export type IpVersion = 4 | 6;
export type IpScope =
	| "public"
	| "private"
	| "loopback"
	| "link-local"
	| "reserved"
	| "documentation"
	| "multicast";

export interface IpClassification {
	ip: string;
	version: IpVersion;
	scope: IpScope;
	isPublic: boolean;
	isBogon: boolean;
	label: string;
}

export interface IpGeoSource {
	provider: "ipwho" | "geojs";
	ip: string;
	country?: string;
	countryCode?: string;
	region?: string;
	city?: string;
	latitude?: number;
	longitude?: number;
	timezone?: string;
	asn?: number;
	isp?: string;
	org?: string;
	domain?: string;
}

export interface RdapEvent {
	action: string;
	date: string;
}

export interface RdapEntity {
	handle?: string;
	name?: string;
	roles: string[];
}

export interface RdapInfo {
	handle?: string;
	name?: string;
	type?: string;
	startAddress?: string;
	endAddress?: string;
	country?: string;
	events: RdapEvent[];
	entities: RdapEntity[];
}

export interface IpLookupDetails {
	ip: string;
	classification: IpClassification;
	ipwho?: IpGeoSource;
	geojs?: IpGeoSource;
	rdap?: RdapInfo;
	errors: Partial<Record<"ipwho" | "geojs" | "rdap", string>>;
	sourcesAgree: boolean | null;
	checkedAt: string;
}

export interface QualityCheck {
	label: string;
	passed: boolean | null;
	points: number;
	detail: string;
}

export interface IpQualitySummary {
	score: number;
	grade: string;
	checks: QualityCheck[];
}

export interface AbuseIpdbSummary {
	abuseConfidenceScore: number;
	totalReports: number;
	numDistinctUsers: number;
	lastReportedAt?: string;
	usageType?: string;
	countryCode?: string;
}

export interface GreyNoiseSummary {
	noise: boolean;
	riot: boolean;
	classification?: string;
	name?: string;
	lastSeen?: string;
}

export interface Ip2LocationSummary {
	countryCode?: string;
	as?: string;
	isProxy: boolean;
	proxyType?: string;
	proxyProvider?: string;
}

export interface ReputationProviderResults {
	abuseipdb?: AbuseIpdbSummary;
	greynoise?: GreyNoiseSummary;
	ip2location?: Ip2LocationSummary;
}

export type RiskLevel = "high" | "caution" | "limited" | "unknown";

export interface IpReputationSummary {
	riskLevel: RiskLevel;
	label: string;
	summary: string;
	signals: string[];
	confidence: "low";
	approximate: true;
	limitation: string;
	providers: ReputationProviderResults;
	providerErrors: Partial<Record<"abuseipdb" | "greynoise" | "ip2location", string>>;
}

export interface IpReputationResponse {
	lookup: IpLookupDetails;
	reputation: IpReputationSummary;
}
