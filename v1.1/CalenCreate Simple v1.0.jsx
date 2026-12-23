/*******************************************************************************
 *
 * Adobe Photoshop Script: CalenCreate Simple v1.0
 *
 * Description: Lightweight calendar generator modeled after Calendar Perfect
 * Creator V4. Builds a 12-month calendar with core layout, typography, and
 * design-style options directly inside Photoshop.
 *
 ******************************************************************************/

#target photoshop

var SCRIPT_VERSION = "1.0";
var SCRIPT_NAME = "CalenCreate Simple v" + SCRIPT_VERSION;
var PREVIEW_LAYER_NAME = "### CALENDAR PREVIEW ###";
var IS_PHOTOSHOP = app.name && String(app.name).toLowerCase().indexOf("photoshop") !== -1;
var CURRENT_DOC = null;
var CURRENT_DOC_HEIGHT = 0;
var DEFAULT_FONT_CHOICES = ["MyriadPro-Regular", "ArialMT", "TimesNewRomanPSMT", "Verdana", "Helvetica"];

var LANGUAGES = {
    "English": {
        months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
        days: ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]
    },
    "Spanish": {
        months: ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"],
        days: ["Do", "Lu", "Ma", "Mi", "Ju", "Vi", "Sa"]
    },
    "German": {
        months: ["Januar", "Februar", "Maerz", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"],
        days: ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"]
    },
    "French": {
        months: ["Janvier", "Fevrier", "Mars", "Avril", "Mai", "Juin", "Juillet", "Aout", "Septembre", "Octobre", "Novembre", "Decembre"],
        days: ["Di", "Lu", "Ma", "Me", "Je", "Ve", "Sa"]
    },
    "Italian": {
        months: ["Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno", "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"],
        days: ["Do", "Lu", "Ma", "Me", "Gi", "Ve", "Sa"]
    },
    "Portuguese": {
        months: ["Janeiro", "Fevereiro", "Marco", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"],
        days: ["Do", "Se", "Te", "Qa", "Qi", "Se", "Sa"]
    }
};

function getDefaultSettings() {
    return {
        year: 2026,
        language: "English",
        startDay: 0,
        fontName: DEFAULT_FONT_CHOICES[0],
        monthTitleSize: 16,
        dayHeaderSize: 9,
        dateSize: 9,
        hSpacing: 36,
        vSpacing: 54,
        dateRowSpacing: 18,
        dateColSpacing: 28,
        monthsPerRow: 4,
        showWeeks: false,
        designStyle: 1
    };
}

// ---------------------------------------------------------------------------
// COLOR & FONT HELPERS
// ---------------------------------------------------------------------------

function validateHexColor(hex) {
    if (!hex) return {valid: false, error: "Empty color value"};
    var cleaned = hex.replace(/\s/g, "");
    if (cleaned.charAt(0) !== "#") cleaned = "#" + cleaned;
    var pattern3 = /^#[0-9A-Fa-f]{3}$/;
    var pattern6 = /^#[0-9A-Fa-f]{6}$/;
    if (pattern3.test(cleaned) || pattern6.test(cleaned)) {
        return {valid: true, hex: cleaned};
    }
    return {valid: false, error: "Invalid hex format"};
}

function hexToRGB(hex) {
    var validation = validateHexColor(hex);
    if (!validation.valid) return [0, 0, 0];
    hex = validation.hex;
    if (hex.length === 4) {
        hex = "#" + hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3];
    }
    var r = parseInt(hex.substring(1, 3), 16) / 255;
    var g = parseInt(hex.substring(3, 5), 16) / 255;
    var b = parseInt(hex.substring(5, 7), 16) / 255;
    return [r, g, b];
}

function createSolidColorFromRGB(r, g, b) {
    if (typeof SolidColor !== "undefined") {
        var solid = new SolidColor();
        solid.rgb.red = r;
        solid.rgb.green = g;
        solid.rgb.blue = b;
        return solid;
    }
    var c = new RGBColor();
    c.red = r;
    c.green = g;
    c.blue = b;
    return c;
}

function hexToColor(hex) {
    var validation = validateHexColor(hex);
    if (!validation.valid) return getBlackColor();
    hex = validation.hex;
    if (hex.length === 4) {
        hex = "#" + hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3];
    }
    var r = parseInt(hex.substring(1, 3), 16);
    var g = parseInt(hex.substring(3, 5), 16);
    var b = parseInt(hex.substring(5, 7), 16);
    return createSolidColorFromRGB(r, g, b);
}

function getBlackColor() {
    return createSolidColorFromRGB(0, 0, 0);
}

function getGrayColor(percent) {
    var val = 255 * (1 - (percent / 100));
    return createSolidColorFromRGB(val, val, val);
}

function getFontIdentifier(fontObj) {
    if (!fontObj) return "";
    if (fontObj.postScriptName) return fontObj.postScriptName;
    if (fontObj.name) return fontObj.name;
    if (fontObj.family) return fontObj.family;
    if (fontObj.fontFamily) return fontObj.fontFamily;
    return String(fontObj);
}

function getFont(fontName) {
    if (app.fonts) {
        try {
            var psFont = app.fonts.getByName(fontName);
            var identifier = getFontIdentifier(psFont);
            if (identifier) return identifier;
        } catch (e) {}
        if (app.fonts.length > 0) {
            return getFontIdentifier(app.fonts[0]);
        }
    }
    return fontName;
}

// ---------------------------------------------------------------------------
// COORDINATE HELPERS
// ---------------------------------------------------------------------------

function toPoints(value) {
    if (value instanceof UnitValue) {
        return value.as("pt");
    }
    if (typeof value === "number") {
        return value;
    }
    return parseFloat(value) || 0;
}

function getDocumentDimensions(doc) {
    var width = doc.width ? toPoints(doc.width) : 0;
    var height = doc.height ? toPoints(doc.height) : 0;
    return {width: width, height: height};
}

function convertY(illustratorY, docHeight) {
    return docHeight - illustratorY;
}

function getLayerBoundsInfo(layer) {
    var bounds = layer.visibleBounds || layer.bounds;
    if (!bounds) return {left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0};
    var left = toPoints(bounds[0]);
    var top = toPoints(bounds[1]);
    var right = toPoints(bounds[2]);
    var bottom = toPoints(bounds[3]);
    return {
        left: left,
        top: top,
        right: right,
        bottom: bottom,
        width: right - left,
        height: top - bottom
    };
}

function setTextLayerPosition(layer, targetLeft, targetTop, docHeight) {
    if (!layer || !layer.textItem) return;
    var bounds = getLayerBoundsInfo(layer);
    var currentLeft = bounds.left;
    var currentTop = bounds.top;
    var targetTopPs = convertY(targetTop, docHeight);
    var position = layer.textItem.position;
    var currentBaselineX = position && position.length > 0 ? toPoints(position[0]) : currentLeft;
    var currentBaselineY = position && position.length > 1 ? toPoints(position[1]) : currentTop;
    var newBaselineX = currentBaselineX - (currentLeft - targetLeft);
    var newBaselineY = currentBaselineY - (currentTop - targetTopPs);
    layer.textItem.position = [
        new UnitValue(newBaselineX, "pt"),
        new UnitValue(newBaselineY, "pt")
    ];
}

function createTextLayer(doc, parentContainer, docHeight, options) {
    var textLayer = doc.artLayers.add();
    if (parentContainer && parentContainer.typename === "LayerSet") {
        try {
            textLayer.move(parentContainer, ElementPlacement.INSIDE);
            textLayer.move(parentContainer, ElementPlacement.PLACEATEND);
        } catch (moveErr) {}
    }
    textLayer.kind = LayerKind.TEXT;
    if (options && options.name) {
        textLayer.name = options.name;
    }
    var textItem = textLayer.textItem;
    textItem.contents = (options && options.contents) ? options.contents : "";
    textItem.size = new UnitValue((options && options.size) ? options.size : 12, "pt");
    if (options && options.font) {
        textItem.font = options.font;
    }
    if (options && options.color) {
        textItem.color = options.color;
    }
    if (options && options.justification) {
        textItem.justification = options.justification;
    } else {
        textItem.justification = Justification.CENTER;
    }
    var initialLeft = (options && options.initialLeft !== undefined) ? options.initialLeft : 0;
    var initialTop = (options && options.initialTop !== undefined) ? options.initialTop : 0;
    textItem.position = [
        new UnitValue(initialLeft, "pt"),
        new UnitValue(convertY(initialTop, docHeight), "pt")
    ];
    return textLayer;
}

function renderTextElement(doc, parentContainer, docHeight, options) {
    var initialLeft = options.left;
    if (initialLeft === undefined && options.center !== undefined) {
        initialLeft = options.center;
    } else if (initialLeft === undefined && options.right !== undefined) {
        initialLeft = options.right;
    } else if (initialLeft === undefined) {
        initialLeft = 0;
    }
    var initialTop = options.top !== undefined ? options.top : 0;
    var layer = createTextLayer(doc, parentContainer, docHeight, {
        contents: options.contents || "",
        size: options.size,
        font: options.font,
        color: options.color,
        name: options.name,
        initialLeft: initialLeft,
        initialTop: initialTop
    });
    var bounds = getLayerBoundsInfo(layer);
    var leftPos;
    if (options.center !== undefined) {
        leftPos = options.center - (bounds.width / 2);
    } else if (options.right !== undefined) {
        leftPos = options.right - bounds.width;
    } else if (options.left !== undefined) {
        leftPos = options.left;
    } else {
        leftPos = 0;
    }
    setTextLayerPosition(layer, leftPos, initialTop, docHeight);
    return layer;
}

// ---------------------------------------------------------------------------
// SHAPE HELPERS
// ---------------------------------------------------------------------------

function createShapeLayer(container, name) {
    if (!CURRENT_DOC) return null;
    var layer = CURRENT_DOC.artLayers.add();
    layer.kind = LayerKind.NORMAL;
    layer.name = name || "Shape";
    if (container && container.typename === "LayerSet") {
        layer.move(container, ElementPlacement.INSIDE);
        layer.move(container, ElementPlacement.PLACEATBEGINNING);
    } else if (container) {
        layer.move(container, ElementPlacement.PLACEAFTER);
    }
    CURRENT_DOC.activeLayer = layer;
    return layer;
}

function drawShape(container, name, points, filled, stroked, color, strokeWidth) {
    if (!CURRENT_DOC || !points || points.length === 0) return;
    if (!filled && !stroked) return;
    var psPoints = [];
    for (var i = 0; i < points.length; i++) {
        psPoints.push([points[i][0], convertY(points[i][1], CURRENT_DOC_HEIGHT)]);
    }
    CURRENT_DOC.selection.select(psPoints);
    var shapeLayer = createShapeLayer(container, name);
    if (shapeLayer) {
        if (filled) {
            CURRENT_DOC.selection.fill(color || getBlackColor(), ColorBlendMode.NORMAL, 100, false);
        }
        if (stroked) {
            var strokeClr = color || getBlackColor();
            var width = strokeWidth || 1;
            try {
                CURRENT_DOC.selection.stroke(strokeClr, width, StrokeLocation.INSIDE);
            } catch (strokeError) {
                try {
                    CURRENT_DOC.selection.contract(width / 2);
                    CURRENT_DOC.selection.stroke(strokeClr, 1, StrokeLocation.INSIDE);
                } catch (ignore) {}
            }
        }
    }
    CURRENT_DOC.selection.deselect();
}

function drawLine(layer, x1, y1, x2, y2, strokeWidth, color) {
    if (!CURRENT_DOC) return;
    var width = strokeWidth || 1;
    var dx = x2 - x1;
    var dy = y2 - y1;
    var length = Math.sqrt((dx * dx) + (dy * dy));
    if (length === 0) return;
    var ux = dx / length;
    var uy = dy / length;
    var px = -uy;
    var py = ux;
    var half = width / 2;
    var points = [
        [x1 + px * half, y1 + py * half],
        [x2 + px * half, y2 + py * half],
        [x2 - px * half, y2 - py * half],
        [x1 - px * half, y1 - py * half]
    ];
    drawShape(layer, "Line", points, true, false, color || getBlackColor(), width);
}

function drawRect(layer, x, y, w, h, filled, stroked, color) {
    var points = [
        [x, y],
        [x + w, y],
        [x + w, y - h],
        [x, y - h]
    ];
    drawShape(layer, "Rectangle", points, filled, stroked, color, 1);
}

function drawRoundedRect(layer, x, y, w, h, radius, filled, stroked, color) {
    drawRect(layer, x, y, w, h, filled, stroked, color);
}

function drawEllipse(layer, centerX, centerY, radius, filled, stroked, color) {
    var segments = 36;
    var points = [];
    for (var i = 0; i < segments; i++) {
        var angle = (Math.PI * 2 * i) / segments;
        var x = centerX + radius * Math.cos(angle);
        var y = centerY + radius * Math.sin(angle);
        points.push([x, y]);
    }
    drawShape(layer, "Ellipse", points, filled, stroked, color, 1);
}

// ---------------------------------------------------------------------------
// OTHER HELPERS
// ---------------------------------------------------------------------------

function removePreviewLayer() {
    try {
        var doc = app.activeDocument;
        var target = null;
        try {
            target = doc.layerSets.getByName(PREVIEW_LAYER_NAME);
        } catch (err) {}
        if (!target) {
            try {
                target = doc.artLayers.getByName(PREVIEW_LAYER_NAME);
            } catch (err2) {}
        }
        if (target) {
            target.remove();
            if (app.redraw) {
                app.redraw();
            }
        }
    } catch (e) {}
}

function getWeekNumber(d) {
    d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
    var yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
}

// ---------------------------------------------------------------------------
// UI
// ---------------------------------------------------------------------------

function showSettingsDialog() {
    var doc = app.activeDocument;
    var settings = getDefaultSettings();

    var dialog = new Window("dialog", SCRIPT_NAME);
    dialog.orientation = "column";
    dialog.alignChildren = ["fill", "top"];
    dialog.spacing = 10;
    dialog.margins = 15;

    var tabGroup = dialog.add("tabbedpanel");
    tabGroup.alignChildren = ["fill", "fill"];
    tabGroup.preferredSize = [420, 360];

    // Settings tab ---------------------------------------------------------
    var settingsTab = tabGroup.add("tab", undefined, "Settings");
    settingsTab.orientation = "column";
    settingsTab.alignChildren = ["fill", "top"];
    settingsTab.spacing = 10;
    settingsTab.margins = 10;

    var generalPanel = settingsTab.add("panel", undefined, "General Settings");
    generalPanel.orientation = "column";
    generalPanel.alignChildren = ["left", "top"];
    generalPanel.spacing = 10;
    generalPanel.margins = [15, 15, 15, 10];

    var topRow = generalPanel.add("group");
    topRow.orientation = "row";
    topRow.alignChildren = ["left", "center"];
    topRow.add("statictext", undefined, "Year:");
    var yearInput = topRow.add("edittext", undefined, settings.year);
    yearInput.characters = 5;
    var showWeeksCheckbox = topRow.add("checkbox", undefined, "Show Week Numbers");
    showWeeksCheckbox.value = settings.showWeeks;

    var langRow = generalPanel.add("group");
    langRow.orientation = "row";
    langRow.alignChildren = ["left", "center"];
    langRow.add("statictext", undefined, "Language:");
    var langNames = [];
    for (var key in LANGUAGES) { langNames.push(key); }
    var langDropdown = langRow.add("dropdownlist", undefined, langNames);
    var langIndex = 0;
    if (langNames && langNames.length > 0) {
        for (var i = 0; i < langNames.length; i++) {
            if (langNames[i] === settings.language) {
                langIndex = i;
                break;
            }
        }
    }
    langDropdown.selection = langIndex;
    langRow.add("statictext", undefined, "    Start Day:");
    var startDayDropdown = langRow.add("dropdownlist", undefined, ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]);
    startDayDropdown.selection = settings.startDay;

    var layoutPanel = settingsTab.add("panel", undefined, "Layout Dimensions");
    layoutPanel.orientation = "column";
    layoutPanel.alignChildren = ["left", "top"];
    layoutPanel.spacing = 8;
    layoutPanel.margins = [15, 15, 15, 10];

    var monthsPerRowGroup = layoutPanel.add("group");
    monthsPerRowGroup.orientation = "row";
    monthsPerRowGroup.add("statictext", undefined, "Months Per Row:").preferredSize = [120, 20];
    var monthsPerRowInput = monthsPerRowGroup.add("edittext", undefined, settings.monthsPerRow);
    monthsPerRowInput.characters = 4;

    var spacingGroup = layoutPanel.add("group");
    spacingGroup.orientation = "row";
    spacingGroup.alignChildren = ["left", "center"];
    spacingGroup.add("statictext", undefined, "Month Spacing:").preferredSize = [120, 20];
    spacingGroup.add("statictext", undefined, "V");
    var vSpacingInput = spacingGroup.add("edittext", undefined, settings.vSpacing);
    vSpacingInput.characters = 4;
    spacingGroup.add("statictext", undefined, "H");
    var hSpacingInput = spacingGroup.add("edittext", undefined, settings.hSpacing);
    hSpacingInput.characters = 4;

    var dateSpacingGroup = layoutPanel.add("group");
    dateSpacingGroup.orientation = "row";
    dateSpacingGroup.alignChildren = ["left", "center"];
    dateSpacingGroup.add("statictext", undefined, "Date Spacing:").preferredSize = [120, 20];
    dateSpacingGroup.add("statictext", undefined, "Row");
    var dateRowSpacingInput = dateSpacingGroup.add("edittext", undefined, settings.dateRowSpacing);
    dateRowSpacingInput.characters = 4;
    dateSpacingGroup.add("statictext", undefined, "Col");
    var dateColSpacingInput = dateSpacingGroup.add("edittext", undefined, settings.dateColSpacing);
    dateColSpacingInput.characters = 4;

    var typographyPanel = settingsTab.add("panel", undefined, "Typography");
    typographyPanel.orientation = "column";
    typographyPanel.alignChildren = ["left", "top"];
    typographyPanel.spacing = 8;
    typographyPanel.margins = [15, 15, 15, 10];

    var fontGroup = typographyPanel.add("group");
    fontGroup.orientation = "row";
    fontGroup.alignChildren = ["left", "center"];
    fontGroup.add("statictext", undefined, "Font Name:").preferredSize = [120, 20];
    var fontDropdown = fontGroup.add("dropdownlist", undefined, DEFAULT_FONT_CHOICES);
    fontDropdown.preferredSize = [180, 22];
    var defaultFontIndex = 0;
    if (DEFAULT_FONT_CHOICES && DEFAULT_FONT_CHOICES.length > 0) {
        for (var df = 0; df < DEFAULT_FONT_CHOICES.length; df++) {
            if (DEFAULT_FONT_CHOICES[df] === settings.fontName) {
                defaultFontIndex = df;
                break;
            }
        }
    }
    fontDropdown.selection = defaultFontIndex;

    var fontSizeGroup = typographyPanel.add("group");
    fontSizeGroup.orientation = "row";
    fontSizeGroup.alignChildren = ["left", "center"];
    fontSizeGroup.add("statictext", undefined, "Title");
    var monthSizeInput = fontSizeGroup.add("edittext", undefined, settings.monthTitleSize);
    monthSizeInput.characters = 3;
    fontSizeGroup.add("statictext", undefined, "Days");
    var dayHeaderSizeInput = fontSizeGroup.add("edittext", undefined, settings.dayHeaderSize);
    dayHeaderSizeInput.characters = 3;
    fontSizeGroup.add("statictext", undefined, "Dates");
    var dateSizeInput = fontSizeGroup.add("edittext", undefined, settings.dateSize);
    dateSizeInput.characters = 3;

    // Styles tab -----------------------------------------------------------
    var stylesTab = tabGroup.add("tab", undefined, "Design Styles");
    stylesTab.orientation = "column";
    stylesTab.alignChildren = ["fill", "top"];
    stylesTab.spacing = 10;
    stylesTab.margins = 10;

    var stylePanel = stylesTab.add("panel", undefined, "Choose Layout Variation");
    stylePanel.orientation = "column";
    stylePanel.alignChildren = ["left", "top"];
    stylePanel.spacing = 6;
    stylePanel.margins = 15;

    var styleNames = [
        "1. Classic (Text Only)",
        "2. Underline Headers",
        "3. Week Separator",
        "4. Horizontal Lines",
        "5. Full Grid",
        "6. Header Block",
        "7. Boxed Month",
        "8. Bubble Dates",
        "9. Circle Outline",
        "10. Checkerboard"
    ];
    var styleRadios = [];
    for (var s = 0; s < styleNames.length; s++) {
        var rb = stylePanel.add("radiobutton", undefined, styleNames[s]);
        if (s === (settings.designStyle - 1)) {
            rb.value = true;
        }
        styleRadios.push(rb);
    }

    // Bottom buttons -------------------------------------------------------
    var bottomGroup = dialog.add("group");
    bottomGroup.orientation = "row";
    bottomGroup.alignment = ["fill", "bottom"];
    bottomGroup.spacing = 8;

    var createButton = bottomGroup.add("button", undefined, "Create", {name: "ok"});
    var cancelButton = bottomGroup.add("button", undefined, "Cancel");
    bottomGroup.add("statictext", undefined, "").alignment = "fill";
    var aboutButton = bottomGroup.add("button", undefined, "About");

    // Helper functions -----------------------------------------------------
    function getSelectedStyle() {
        for (var i = 0; i < styleRadios.length; i++) {
            if (styleRadios[i].value) return i + 1;
        }
        return 1;
    }

    function getSettingsFromUI() {
        return {
            year: parseInt(yearInput.text, 10),
            language: langDropdown.selection ? langDropdown.selection.text : "English",
            startDay: startDayDropdown.selection ? startDayDropdown.selection.index : 0,
            fontName: fontDropdown.selection ? fontDropdown.selection.text : DEFAULT_FONT_CHOICES[0],
            monthTitleSize: parseFloat(monthSizeInput.text),
            dayHeaderSize: parseFloat(dayHeaderSizeInput.text),
            dateSize: parseFloat(dateSizeInput.text),
            hSpacing: parseFloat(hSpacingInput.text),
            vSpacing: parseFloat(vSpacingInput.text),
            dateRowSpacing: parseFloat(dateRowSpacingInput.text),
            dateColSpacing: parseFloat(dateColSpacingInput.text),
            monthsPerRow: parseInt(monthsPerRowInput.text, 10),
            showWeeks: showWeeksCheckbox.value,
            designStyle: getSelectedStyle()
        };
    }

    aboutButton.onClick = function() {
        alert("CalenCreate Simple v" + SCRIPT_VERSION + "\nPhotoshop Edition\n\n" +
              "Build lightweight 12-month calendars with 10 quick styles.");
    };

    createButton.onClick = function() {
        removePreviewLayer();
        var currentSettings = getSettingsFromUI();
        if (isNaN(currentSettings.year)) {
            alert("Please enter a valid year.");
            return;
        }
        createYearCalendarSimple(doc, currentSettings, false);
        dialog.close();
    };

    cancelButton.onClick = function() {
        removePreviewLayer();
        dialog.close();
    };

    dialog.onClose = function() {
        removePreviewLayer();
    };

    // No preview logic required when dialog shows.
    dialog.center();
    dialog.show();
}

// ---------------------------------------------------------------------------
// CALENDAR GENERATION
// ---------------------------------------------------------------------------

function createYearCalendarSimple(doc, settings, isPreview) {
    try {
        var monthsPerRow = settings.monthsPerRow;
        if (isNaN(monthsPerRow) || monthsPerRow < 1) monthsPerRow = 1;

        var docBounds = doc.bounds || [0, doc.height, doc.width, 0];
        var docLeft = toPoints(docBounds[0] || 0);
        var docTop = toPoints(docBounds[1] || 0);
        var docRight = toPoints(docBounds[2] || 0);
        var docBottom = toPoints(docBounds[3] || 0);
        var docWidth = docRight - docLeft;
        var docHeight = docTop - docBottom;
        if (docWidth <= 0 || docHeight <= 0) {
            var dims = getDocumentDimensions(doc);
            docWidth = dims.width;
            docHeight = dims.height;
            docLeft = 0;
            docBottom = 0;
            docTop = docHeight;
        }

        CURRENT_DOC = doc;
        CURRENT_DOC_HEIGHT = docHeight;

        var startX = docLeft + 72;
        var startY = docTop - 72;
        var cellWidth = settings.dateColSpacing;
        var rowHeight = settings.dateRowSpacing;
        var weekColWidth = settings.showWeeks ? 40 : 0;
        var monthBoxWidth = (cellWidth * 7) + weekColWidth;

        var langData = LANGUAGES[settings.language] || LANGUAGES["English"];
        var monthNames = langData.months;
        var rawDayNames = langData.days;

        var fontName = getFont(settings.fontName);
        var textColor = getBlackColor();
        var grayColor = getGrayColor(40);
        var lightGrayColor = getGrayColor(12);
        var MAIN_TITLE_SIZE = 48;

        var calendarLayer = doc.layerSets.add();
        calendarLayer.name = isPreview ? PREVIEW_LAYER_NAME : (settings.year + " Calendar (Simple)");
        var simpleParent = null;
        if (doc.activeLayer) {
            if (doc.activeLayer.typename === "LayerSet") {
                simpleParent = doc.activeLayer;
            } else if (doc.activeLayer.parent && doc.activeLayer.parent.typename === "LayerSet") {
                simpleParent = doc.activeLayer.parent;
            }
        }
        if (simpleParent) {
            try {
                calendarLayer.move(simpleParent, ElementPlacement.INSIDE);
                calendarLayer.move(simpleParent, ElementPlacement.PLACEATEND);
            } catch (simpleMoveErr) {}
        }

        renderTextElement(doc, calendarLayer, docHeight, {
            contents: String(settings.year),
            size: MAIN_TITLE_SIZE,
            font: fontName,
            color: textColor,
            name: "Year Title",
            center: startX + (monthBoxWidth * monthsPerRow + settings.hSpacing * (monthsPerRow - 1)) / 2,
            top: startY
        });

        startY -= (MAIN_TITLE_SIZE + 30);

        for (var month = 0; month < 12; month++) {
            var col = month % monthsPerRow;
            var row = Math.floor(month / monthsPerRow);
            var monthOriginX = startX + col * (monthBoxWidth + settings.hSpacing);
            var extraPadding = (settings.designStyle === 7) ? 180 : 160;
            var monthOriginY = startY - row * (extraPadding + settings.vSpacing);

            var monthTitleLayer = renderTextElement(doc, calendarLayer, docHeight, {
                contents: monthNames[month].toUpperCase(),
                size: settings.monthTitleSize,
                font: fontName,
                color: textColor,
                name: "Month Title " + (month + 1),
                center: monthOriginX + (monthBoxWidth / 2),
                top: monthOriginY
            });

            var dayHeaderY = monthOriginY - settings.monthTitleSize - 10;

            if (settings.designStyle === 7) {
                var boxPadding = 15;
                var boxTop = monthOriginY + boxPadding;
                var fixedHeight = boxPadding + settings.monthTitleSize + 10 +
                    settings.dayHeaderSize + 10 + (6 * rowHeight) + boxPadding;
                var fixedWidth = monthBoxWidth + (boxPadding * 2);
                drawRoundedRect(calendarLayer, monthOriginX - boxPadding, boxTop, fixedWidth, fixedHeight, 10, false, true, textColor);
            }

            if (settings.showWeeks) {
                renderTextElement(doc, calendarLayer, docHeight, {
                    contents: "Wk",
                    size: settings.dayHeaderSize,
                    font: fontName,
                    color: textColor,
                    name: "Week Header " + (month + 1),
                    center: monthOriginX + (weekColWidth / 2),
                    top: dayHeaderY
                });
            }

            var dayNames = rawDayNames.slice(settings.startDay).concat(rawDayNames.slice(0, settings.startDay));
            for (var d = 0; d < dayNames.length; d++) {
                var cellCenterX = monthOriginX + weekColWidth + (d * cellWidth) + (cellWidth / 2);
                renderTextElement(doc, calendarLayer, docHeight, {
                    contents: dayNames[d],
                    size: settings.dayHeaderSize,
                    font: fontName,
                    color: textColor,
                    name: "Day Header " + dayNames[d] + " " + (month + 1),
                    center: cellCenterX,
                    top: dayHeaderY
                });
            }

            if (settings.designStyle === 2) {
                var underlineY = dayHeaderY - settings.dayHeaderSize - 2;
                var underlineStart = monthOriginX + weekColWidth;
                var underlineEnd = underlineStart + (cellWidth * 7);
                drawLine(calendarLayer, underlineStart, underlineY, underlineEnd, underlineY, 0.5, textColor);
            }

            if (settings.designStyle === 6) {
                var headerBgWidth = monthBoxWidth;
                var hBlockTop = dayHeaderY + (settings.dayHeaderSize / 2) + 4;
                drawRect(calendarLayer, monthOriginX, hBlockTop, headerBgWidth, settings.dayHeaderSize + 12, true, false, lightGrayColor);
            }

            var dateY = dayHeaderY - settings.dayHeaderSize - 8;
            var firstDayObj = new Date(settings.year, month, 1);
            var daysInMonth = new Date(settings.year, month + 1, 0).getDate();
            var actualDayOfWeek = firstDayObj.getDay();
            var visualStartColumn = (actualDayOfWeek - settings.startDay + 7) % 7;
            var lastDrawnRow = -1;
            var maxRowIndex = 0;

            for (var day = 1; day <= daysInMonth; day++) {
                var absoluteIndex = (day - 1) + visualStartColumn;
                var dateRow = Math.floor(absoluteIndex / 7);
                var dateCol = absoluteIndex % 7;
                maxRowIndex = Math.max(maxRowIndex, dateRow);
                var currentY = dateY - (dateRow * rowHeight);
                var cellCenterX = monthOriginX + weekColWidth + (dateCol * cellWidth) + (cellWidth / 2);

                if (settings.showWeeks && dateRow !== lastDrawnRow) {
                    var calcDate = new Date(settings.year, month, day);
                    if (settings.startDay === 0) calcDate.setDate(calcDate.getDate() + 1);
                    var weekNumber = getWeekNumber(calcDate);
                    renderTextElement(doc, calendarLayer, docHeight, {
                        contents: String(weekNumber),
                        size: settings.dateSize,
                        font: fontName,
                        color: textColor,
                        name: "Week Number " + weekNumber + " " + (month + 1),
                        center: monthOriginX + (weekColWidth / 2),
                        top: currentY
                    });
                    lastDrawnRow = dateRow;
                }

                renderTextElement(doc, calendarLayer, docHeight, {
                    contents: String(day),
                    size: settings.dateSize,
                    font: fontName,
                    color: textColor,
                    name: "Date " + day + " (" + (month + 1) + ")",
                    center: cellCenterX,
                    top: currentY
                });

                if (settings.designStyle === 8 || settings.designStyle === 9) {
                    drawEllipse(calendarLayer, cellCenterX, currentY - (settings.dateSize / 3),
                        (settings.dateSize * 0.9), false, true, textColor);
                }

                if (settings.designStyle === 10) {
                    if ((dateRow + dateCol) % 2 === 0) {
                        var gridLeft = monthOriginX + weekColWidth + (dateCol * cellWidth);
                        var boxTop = currentY + (rowHeight - settings.dateSize) / 2;
                        drawRect(calendarLayer, gridLeft, boxTop, cellWidth, rowHeight, true, false, lightGrayColor);
                    }
                }
            }

            var rowsToDraw = (settings.designStyle === 4 || settings.designStyle === 5) ? 5 : maxRowIndex;
            var startGridY = dateY + (rowHeight - settings.dateSize) / 2;
            var gridBottomY = startGridY - ((rowsToDraw + 1) * rowHeight);

            if (settings.designStyle === 3 && settings.showWeeks) {
                var sepX = monthOriginX + weekColWidth;
                drawLine(calendarLayer, sepX, dayHeaderY + 10, sepX, gridBottomY, 0.5, textColor);
            }

            if (settings.designStyle === 4 || settings.designStyle === 5) {
                var tableLeft = monthOriginX;
                var tableRight = monthOriginX + monthBoxWidth;
                for (var r = 0; r <= rowsToDraw + 1; r++) {
                    var ly = startGridY - (r * rowHeight);
                    var strokeColor = (settings.designStyle === 4) ? grayColor : textColor;
                    drawLine(calendarLayer, tableLeft, ly, tableRight, ly, 0.25, strokeColor);
                }
            }

            if (settings.designStyle === 5) {
                var tableTop = startGridY;
                var tableBot = tableTop - ((rowsToDraw + 1) * rowHeight);
                drawLine(calendarLayer, monthOriginX, tableTop, monthOriginX, tableBot, 0.25, textColor);
                if (settings.showWeeks) {
                    var wx = monthOriginX + weekColWidth;
                    drawLine(calendarLayer, wx, tableTop, wx, tableBot, 0.25, textColor);
                }
                var startDaysX = monthOriginX + weekColWidth;
                for (var c = 1; c <= 7; c++) {
                    var lx = startDaysX + (c * cellWidth);
                    drawLine(calendarLayer, lx, tableTop, lx, tableBot, 0.25, textColor);
                }
            }
        }

        if (app.redraw) {
            app.redraw();
        }
    } catch (e) {
        if (!isPreview) {
            alert("Calendar Generation Error:\n" + e.toString() + "\nLine: " + e.line);
        }
        throw e;
    } finally {
        CURRENT_DOC = null;
        CURRENT_DOC_HEIGHT = 0;
    }
}

// ---------------------------------------------------------------------------
// ENTRY POINT
// ---------------------------------------------------------------------------

function main() {
    if (app.documents.length === 0) {
        alert("Error: Please open a document before running this script.");
        return;
    }
    showSettingsDialog();
}

main();

