from __future__ import annotations

try:
    import torch
    from torch import nn
    TORCH_AVAILABLE = True
except ImportError:
    torch = None
    nn = None
    TORCH_AVAILABLE = False

_ModuleBase = nn.Module if TORCH_AVAILABLE else object


class DoubleConv(_ModuleBase):
    def __init__(self, in_channels: int, out_channels: int):
        super().__init__()
        self.layers = nn.Sequential(
            nn.Conv2d(in_channels, out_channels, 3, padding=1, bias=False),
            nn.BatchNorm2d(out_channels),
            nn.ReLU(inplace=True),
            nn.Conv2d(out_channels, out_channels, 3, padding=1, bias=False),
            nn.BatchNorm2d(out_channels),
            nn.ReLU(inplace=True),
        )

    def forward(self, inputs: torch.Tensor) -> torch.Tensor:
        return self.layers(inputs)


class AgricultureVisionUNet(_ModuleBase):
    def __init__(self, in_channels: int = 4, out_channels: int = 6):
        super().__init__()
        self.down1 = DoubleConv(in_channels, 32)
        self.down2 = DoubleConv(32, 64)
        self.down3 = DoubleConv(64, 128)
        self.pool = nn.MaxPool2d(2)
        self.bottleneck = DoubleConv(128, 256)
        self.up3 = nn.ConvTranspose2d(256, 128, 2, stride=2)
        self.conv3 = DoubleConv(256, 128)
        self.up2 = nn.ConvTranspose2d(128, 64, 2, stride=2)
        self.conv2 = DoubleConv(128, 64)
        self.up1 = nn.ConvTranspose2d(64, 32, 2, stride=2)
        self.conv1 = DoubleConv(64, 32)
        self.head = nn.Conv2d(32, out_channels, 1)

    def forward(self, inputs: torch.Tensor) -> torch.Tensor:
        skip1 = self.down1(inputs)
        skip2 = self.down2(self.pool(skip1))
        skip3 = self.down3(self.pool(skip2))
        outputs = self.bottleneck(self.pool(skip3))
        outputs = self.up3(outputs)
        outputs = self.conv3(torch.cat((outputs, skip3), dim=1))
        outputs = self.up2(outputs)
        outputs = self.conv2(torch.cat((outputs, skip2), dim=1))
        outputs = self.up1(outputs)
        outputs = self.conv1(torch.cat((outputs, skip1), dim=1))
        return self.head(outputs)


ARCHITECTURE_NAME = "agriculture_vision_unet_v1"
NUM_CLASSES = 9
CLASS_NAMES = (
    "double_plant",
    "drydown",
    "endrow",
    "nutrient_deficiency",
    "planter_skip",
    "storm_damage",
    "standing_water",
    "waterway",
    "weed_cluster",
)