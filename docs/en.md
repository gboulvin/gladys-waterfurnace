# WaterFurnace

WaterFurnace geothermal heat pumps: modes, temperatures, power and status in Gladys.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **WaterFurnace** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and enter the email and password of your WaterFurnace Symphony account (website or app). Optionally change the refresh interval (60 to 3600 seconds, 300 by default). Save, then click **Test the connection**: the integration says how many heat pumps it found.

The integration reads the WaterFurnace cloud, so an internet connection is required. It is read-only: it never changes your unit's settings.

## Usage

Open the **Devices** discovery tab: one device per heat pump of your account is offered. Add it to get these features: room temperature and humidity, heating and cooling setpoints, entering water, leaving water and leaving air temperatures, five power draws (total, compressor, fan, auxiliary heat, loop pump) and the mode of operation as text. Temperatures are reported in °F and Gladys converts them to your unit.

## Scenes and dashboards

- **Trigger "Mode of operation changed"**: fires when a heat pump goes from one mode to another. Variables: heat pump name, new mode, previous mode.
- **Trigger "Heat pump offline"**: fires once when a heat pump stops answering the cloud. Variable: heat pump name.
- **Action "Refresh a heat pump"**: reads the cloud now. Outputs: unit online, mode of operation.
- **Widget "Heat pump"**: room temperature, power, mode, connection and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-waterfurnace/issues).
