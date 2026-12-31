/* Where things stand in puck.webp. Written by a script together with the picture, so change nothing here.
   All numbers are pixels of the picture. w, h: the size of a view. base: its place in the sheet, x, y, width, height.
   shade, raised, poses: the same, then the place in the view. A pose begins with its pitch and its roll, -1 to 1.
   side, ahead, rise: how far the cap goes for 1. sink: middle and radii of the edge where the cap sinks out of sight. cap: middle and radii of the cap.
   lean: how far a tilted cap leans to the side for a step up, how many steps of rise the point it turns around is above that edge, and how much larger its cut is there.
   ring: the middle of the circle on the base around the cap, then the ways to its right end and to its far end. */
export default {
    side: {
        w: 406, h: 380, base: [6, 6, 406, 380], shade: [6, 762, 224, 171, 118, 77], raised: [6, 392, 239, 184, 117, 75],
        side: [18.9, 7.0], ahead: [9.2, -14.4], rise: [0.0, -13.6],
        sink: [213.4, 155.8, 84.6, 65.1], lean: [0.249, 1.213, 1.031], cap: [213.0, 137.0, 87.0, 82.0], ring: [213.4, 152.9, 95.4, 35.8, 46.6, -73.4],
        poses: [[0, 0, 366, 939, 174, 164, 126, 55], [-1.0, 0, 348, 1447, 176, 147, 126, 63], [-0.75, 0, 166, 1447, 176, 152, 126, 61], [-0.5, 0, 370, 1281, 174, 156, 127, 59], [-0.25, 0, 6, 1281, 174, 160, 127, 57], [0.25, 0, 6, 939, 174, 168, 126, 53], [0.5, 0, 371, 582, 175, 171, 125, 52], [0.75, 0, 6, 582, 175, 174, 125, 50], [1.0, 0, 451, 392, 176, 177, 125, 48], [0, -1.0, 186, 1281, 178, 158, 124, 58], [0, -0.75, 369, 1113, 178, 160, 124, 57], [0, -0.5, 187, 1113, 176, 161, 125, 57], [0, -0.25, 6, 1113, 175, 162, 125, 56], [0, 0.25, 186, 939, 174, 166, 127, 54], [0, 0.5, 419, 762, 176, 168, 126, 53], [0, 0.75, 236, 762, 177, 170, 125, 52], [0, 1.0, 187, 582, 178, 173, 125, 50]],
    },
    top: {
        w: 268, h: 378, base: [418, 6, 268, 378], shade: [251, 392, 194, 178, 52, 86],
        side: [18.6, 0.0], ahead: [0.0, -16.8], rise: [0.0, -7.9],
        sink: [133.1, 160.6, 74.8, 67.9], lean: [0.249, 1.213, 1.031], cap: [133.0, 150.0, 77.0, 78.0], ring: [133.1, 158.7, 93.8, 0.0, 0.0, -85.2],
        poses: [[0, 0, 6, 1447, 154, 156, 56, 72]],
    },
};
