import * as Cesium from 'cesium';

const partsToLoad = [
  { url: '../../SampleData/MultipartVehicle_part1.czml', range: [0, 1500], requested: false, loaded: false },
  { url: '../../SampleData/MultipartVehicle_part2.czml', range: [1500, 3000], requested: false, loaded: false },
  { url: '../../SampleData/MultipartVehicle_part3.czml', range: [3000, 4500], requested: false, loaded: false }
];

const preloadTimeInSeconds = 100;

async function exampleUsage(containerId = 'cesiumContainer') {
  const viewer = new Cesium.Viewer(containerId, { shouldAnimate: true });
  const dataSource = new Cesium.CzmlDataSource();
  await viewer.dataSources.add(dataSource);

  let vehicleEntity: Cesium.Entity | undefined;

  const processPart = async (part: (typeof partsToLoad)[number]) => {
    part.requested = true;
    await dataSource.process(part.url);
    part.loaded = true;

    if (!viewer.trackedEntity) {
      vehicleEntity = viewer.trackedEntity = dataSource.entities.getById('Vehicle');
    }
  };

  await processPart(partsToLoad[0]);

  viewer.clock.onTick.addEventListener((clock) => {
    const timeOffset = Cesium.JulianDate.secondsDifference(clock.currentTime, clock.startTime);

    partsToLoad
      .filter((part) =>
        !part.requested &&
        timeOffset >= part.range[0] - preloadTimeInSeconds &&
        timeOffset <= part.range[1]
      )
      .forEach((part) => {
        processPart(part);
      });

    if (vehicleEntity) {
      const fuelProperty = vehicleEntity.properties?.fuel_remaining;
      if (Cesium.defined(fuelProperty)) {
        const fuel = fuelProperty.getValue(clock.currentTime);
        if (Cesium.defined(fuel)) {
          // eslint-disable-next-line no-console
          console.log(`Fuel: ${fuel.toFixed(2)} gal`);
        }
      }
    }
  });

  return { viewer, dataSource };
}

export { exampleUsage };
