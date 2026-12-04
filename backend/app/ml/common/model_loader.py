from app.ml.common.device import get_device

class ModelRegistry:
    _instance = None
    _segmentation_model = None
    _disease_model = None
    _yield_model = None

    @classmethod
    def get_instance(cls):
        if cls._instance is None:
            cls._instance = cls()
        return cls._instance

    def get_segmentation_model(self):
        if self._segmentation_model is None:
            from app.ml.segmentation.model import AgricultureVisionSegmentationEngine
            self._segmentation_model = AgricultureVisionSegmentationEngine(device=get_device())
        return self._segmentation_model

    def get_disease_model(self):
        if self._disease_model is None:
            from app.ml.disease.model import CropDiseaseDiagnosticEngine
            self._disease_model = CropDiseaseDiagnosticEngine(device=get_device())
        return self._disease_model

    def get_yield_model(self):
        if self._yield_model is None:
            from app.ml.yield_prediction.model import AgronomicYieldRegressionEngine
            self._yield_model = AgronomicYieldRegressionEngine()
        return self._yield_model

    def load_models(self):
        self.get_segmentation_model()

model_registry = ModelRegistry.get_instance()
