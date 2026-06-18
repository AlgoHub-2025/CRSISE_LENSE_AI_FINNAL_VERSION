# utils/risk_scoring.py

class RiskScoringEngine:
    """
    Weighted scoring model:
    Text Analysis: 30%
    Image Analysis: 40%
    Location Verification: 15%
    Historical Risk Data: 10%
    Weather/Seismic API: 5%
    """

    def calculate_risk(
        self,
        text_confidence: float,
        image_confidence: float,
        location_verified: bool,
        historical_risk_score: float = 50.0,
        weather_seismic_score: float = 50.0
    ):
        """
        Calculates the final risk score and returns the alert level.
        All confidences/scores should be out of 100.
        """
        # Normalize inputs (0-100)
        t_score = max(0, min(100, text_confidence))
        i_score = max(0, min(100, image_confidence))
        loc_score = 100.0 if location_verified else 0.0
        hist_score = max(0, min(100, historical_risk_score))
        api_score = max(0, min(100, weather_seismic_score))

        # Weights
        w_t = 0.30
        w_i = 0.40
        w_l = 0.15
        w_h = 0.10
        w_a = 0.05

        final_score = (
            (t_score * w_t) +
            (i_score * w_i) +
            (loc_score * w_l) +
            (hist_score * w_h) +
            (api_score * w_a)
        )

        alert_level = self._determine_alert_level(final_score)

        return {
            "final_score": round(final_score, 2),
            "alert_level": alert_level,
            "breakdown": {
                "text": t_score,
                "image": i_score,
                "location": loc_score,
                "historical": hist_score,
                "api": api_score
            }
        }

    def _determine_alert_level(self, score: float) -> str:
        """
        Green: < 50%
        Yellow: 50% - 75%
        Orange: 75% - 90%
        Red: > 90%
        """
        if score > 90:
            return "RED"
        elif score >= 75:
            return "ORANGE"
        elif score >= 50:
            return "YELLOW"
        else:
            return "GREEN"

risk_scoring_engine = RiskScoringEngine()
