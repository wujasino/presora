export interface AnalysisResult {
  id: string;
  brandName: string;
  timestamp: string;
  trustScore: number;
  dimensions: {
    authority: number;
    sentiment: number;
    accuracy: number;
    mentions: number;
    recency: number;
  };
  sources: SourceResult[];
  sentimentTrend: { date: string; score: number }[];
  sourceBreakdown: { name: string; value: number; color: string }[];
  status: 'brewing' | 'completed' | 'failed';
}

export interface SourceResult {
  model: string;
  modelId?: string;
  modelVersion?: string;
  generatedAt?: string;
  questionSetVersion?: string;
  answers?: { id: string; question: string; answer: string }[];
  citations?: { url: string; title: string }[];
  sentiment: 'Positive' | 'Neutral' | 'Negative';
  association: string;
  score: number;
}

export interface PricingTier {
  name: string;
  price: string;
  monthlyPrice?: string;
  yearlyPrice?: string;
  periodKey: string;
  descriptionKey: string;
  featureKeys: string[];
  highlighted?: boolean;
}
