/*******************************************************************************
 *
 * Adobe Photoshop Script: PS CalenCreate Pro v1.1
 *
 * Description: Professional calendar generator with comprehensive customization,
 * holiday management, multiple design styles, and advanced typography/color control.
 *
 * NEW IN V1.1:
 * - Fixed checkbox visibility issues
 * - Added Show Week Numbers option
 * - All 10 design styles from V4 (Classic, Underline, Week Separator, 
 *   Horizontal Lines, Full Grid, Header Block, Boxed, Bubble Dates, 
 *   Circle Outlines, Checkerboard)
 * - Single letter day names (S M T W T F S)
 * - Scrollable font selection when all system fonts loaded
 * - Weekend day selection (Saturday/Sunday checkboxes)
 * - Color preview boxes next to hex inputs
 * - Optional color picker dialog
 * - Holiday dates colored by default (list optional)
 *
 * V1.0 FEATURES:
 * - Complete UI redesign with 5 specialized tabs
 * - Custom day and month names
 * - Holiday/event import and management (CSV/TXT)
 * - Advanced typography controls with case transformations
 * - Full color customization with hex color support
 * - RTL language support
 * - Previous/next month days display
 * - Weekend highlighting
 * - Settings persistence (Save/Load/Export/Import)
 * - Live preview with all customizations
 *
 ******************************************************************************/

#target photoshop

// ============================================================================
// GLOBAL CONSTANTS
// ============================================================================

var PREVIEW_LAYER_NAME = "### CALENDAR PREVIEW ###";
var SCRIPT_VERSION = "1.1";
var SCRIPT_NAME = "PS CalenCreate Pro v" + SCRIPT_VERSION;
var IS_PHOTOSHOP = app.name && String(app.name).toLowerCase().indexOf("photoshop") !== -1;
var CURRENT_DOC = null;
var CURRENT_DOC_HEIGHT = 0;

// ============================================================================
// LANGUAGE DATA - Updated to single letter day names
// ============================================================================

var LANGUAGES = {
    "English": {
        months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
        days: ["S", "M", "T", "W", "T", "F", "S"]
    },
    "Spanish": {
        months: ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"],
        days: ["D", "L", "M", "M", "J", "V", "S"]
    },
    "German": {
        months: ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"],
        days: ["S", "M", "D", "M", "D", "F", "S"]
    },
    "French": {
        months: ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"],
        days: ["D", "L", "M", "M", "J", "V", "S"]
    },
    "Italian": {
        months: ["Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno", "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"],
        days: ["D", "L", "M", "M", "G", "V", "S"]
    },
    "Portuguese": {
        months: ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"],
        days: ["D", "S", "T", "Q", "Q", "S", "S"]
    }
};

// ============================================================================
// CACHED FONT LIST
// ============================================================================

var cachedFontList = null;
var cachedAllFonts = false;

function getFontIdentifier(fontObj) {
    if (!fontObj) return "";
    if (fontObj.postScriptName) return fontObj.postScriptName;
    if (fontObj.name) return fontObj.name;
    if (fontObj.family) return fontObj.family;
    if (fontObj.fontFamily) return fontObj.fontFamily;
    return String(fontObj);
}

// ============================================================================
// DEFAULT SETTINGS
// ============================================================================

function getDefaultSettings() {
    var langData = LANGUAGES["English"];
    return {
        // General
        year: 2026,
        language: "English",
        rtl: false,
        showPreviousMonth: false,
        startDay: 0,
        layoutColumns: 4,
        layoutRows: 3,
        hSpacing: 50,
        vSpacing: 20,
        showWeeks: false,
        dateRowSpacing: 18,
        dateColSpacing: 28,
        
        // Month title options
        monthTitleAlignment: "center",  // left, center, right
        showMonthNumber: false,  // Show 01, 02, etc. before month name
        
        // Weekend selection (new in V1.1)
        weekendSaturday: true,
        weekendSunday: true,
        
        // Custom Names
        customMonths: langData.months.slice(),
        customDays: langData.days.slice(),
        
        // Holidays
        holidays: [],
        colorHolidayDates: true,  // Color holiday dates on calendar
        showHolidayList: false,  // Default OFF - dates are colored instead
        holidayListTitle: "Holidays",
        holidayListColumns: 3,
        holidayListColSpacing: 50,
        holidayListPosition: "bottom",  // left, top, bottom
        
        // Typography
        loadAllFonts: false,
        typography: {
            yearTitle: {font: "MyriadPro-Regular", size: 100, textCase: "UPPERCASE"},
            monthTitles: {font: "MyriadPro-Regular", size: 24, textCase: "UPPERCASE"},
            dayNames: {font: "MyriadPro-Regular", size: 10, textCase: "Default"},
            dates: {font: "MyriadPro-Regular", size: 12},
            holidayListTitle: {font: "MyriadPro-Regular", size: 18, textCase: "Default"},
            holidayListText: {font: "MyriadPro-Regular", size: 9}
        },
        
        // Colors (hex strings)
        colors: {
            yearTitle: "#000000",
            monthTitle: "#000000",
            dayNames: "#323232",
            weekendDayName: "#323232",
            dates: "#000000",
            weekendColor: "#CB3232",
            otherMonthDays: "#CCCCCC",
            holidayDayColor: "#00B000",
            listTitleColor: "#000000",
            listDateColor: "#484b4b",
            listNameColor: "#008000"
        },
        
        // Legacy compatibility
        dateRowSpacing: 18,
        dateColSpacing: 28,
        designOptions: {
            presetName: "Custom",
            monthBoxed: false,
            boxedCornerStyle: "rounded",
            headerStyle: "classic", // classic, underline, headerBlock
            weekSeparator: false,
            weekStyle: "none",      // none, horizontal, vertical, fullGrid
            dateStyle: "none"      // none, bubble, circle, checkerboard
        }
    };
}

// ============================================================================
// HELPER FUNCTIONS - COLORS
// ============================================================================

function validateHexColor(hex) {
    if (!hex) return {valid: false, error: "Empty color value"};
    
    var cleaned = hex.replace(/\s/g, '');
    if (cleaned.charAt(0) !== '#') cleaned = '#' + cleaned;
    
    var pattern3 = /^#[0-9A-Fa-f]{3}$/;
    var pattern6 = /^#[0-9A-Fa-f]{6}$/;
    
    if (pattern3.test(cleaned) || pattern6.test(cleaned)) {
        return {valid: true, hex: cleaned};
    }
    
    return {valid: false, error: "Invalid hex format (use #RGB or #RRGGBB)"};
}

function hexToRGB(hex) {
    var validation = validateHexColor(hex);
    if (!validation.valid) {
        return [0, 0, 0];
    }
    
    hex = validation.hex;
    
    // Expand 3-digit hex to 6-digit
    if (hex.length === 4) {
        hex = '#' + hex.charAt(1) + hex.charAt(1) + hex.charAt(2) + hex.charAt(2) + hex.charAt(3) + hex.charAt(3);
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
    if (!validation.valid) {
        // Return black as fallback
        return getBlackColor();
    }
    
    hex = validation.hex;
    
    // Expand 3-digit hex to 6-digit
    if (hex.length === 4) {
        hex = '#' + hex.charAt(1) + hex.charAt(1) + hex.charAt(2) + hex.charAt(2) + hex.charAt(3) + hex.charAt(3);
    }
    
    var r = parseInt(hex.substring(1, 3), 16);
    var g = parseInt(hex.substring(3, 5), 16);
    var b = parseInt(hex.substring(5, 7), 16);
    
    if (IS_PHOTOSHOP) {
        return createSolidColorFromRGB(r, g, b);
    }
    
    if (typeof DocumentColorSpace !== "undefined" && app.activeDocument.documentColorSpace === DocumentColorSpace.RGB) {
        return createSolidColorFromRGB(r, g, b);
    } else if (typeof CMYKColor !== "undefined") {
        // Convert RGB to CMYK
        var rNorm = r / 255;
        var gNorm = g / 255;
        var bNorm = b / 255;
        
        var k = 1 - Math.max(rNorm, gNorm, bNorm);
        var c = new CMYKColor();
        
        if (k === 1) {
            c.cyan = 0;
            c.magenta = 0;
            c.yellow = 0;
            c.black = 100;
        } else {
            c.cyan = ((1 - rNorm - k) / (1 - k)) * 100;
            c.magenta = ((1 - gNorm - k) / (1 - k)) * 100;
            c.yellow = ((1 - bNorm - k) / (1 - k)) * 100;
            c.black = k * 100;
        }
        return c;
    }
    
    return createSolidColorFromRGB(r, g, b);
}

function getBlackColor() {
    if (IS_PHOTOSHOP) {
        return createSolidColorFromRGB(0, 0, 0);
    }
    if (typeof DocumentColorSpace !== "undefined" && app.activeDocument.documentColorSpace === DocumentColorSpace.RGB) {
        return createSolidColorFromRGB(0, 0, 0);
    } else if (typeof CMYKColor !== "undefined") {
        var c = new CMYKColor();
        c.cyan = 0; c.magenta = 0; c.yellow = 0; c.black = 100;
        return c;
    }
    return createSolidColorFromRGB(0, 0, 0);
}

function getGrayColor(percent) {
    if (IS_PHOTOSHOP) {
        var gray = 255 * (1 - (percent/100));
        return createSolidColorFromRGB(gray, gray, gray);
    }
    if (typeof DocumentColorSpace !== "undefined" && app.activeDocument.documentColorSpace === DocumentColorSpace.RGB) {
        var val = 255 * (1 - (percent/100));
        return createSolidColorFromRGB(val, val, val);
    } else if (typeof CMYKColor !== "undefined") {
        var c = new CMYKColor();
        c.cyan = 0; c.magenta = 0; c.yellow = 0; c.black = percent;
        return c;
    }
    var fallback = 255 * (1 - (percent/100));
    return createSolidColorFromRGB(fallback, fallback, fallback);
}

// ============================================================================
// HELPER FUNCTIONS - COORDINATES
// ============================================================================

function toPoints(value) {
    if (value instanceof UnitValue) {
        return value.as('pt');
    }
    return value;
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
    if (!layer || !layer.bounds) {
        return {left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0};
    }
    var bounds = layer.bounds;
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
    if (options && options.contents !== undefined) {
        textItem.contents = options.contents;
    } else {
        textItem.contents = "";
    }
    var fontSize = (options && options.size) ? options.size : 12;
    textItem.size = new UnitValue(fontSize, "pt");
    if (options && options.font) {
        textItem.font = options.font;
    }
    if (options && options.color) {
        textItem.color = options.color;
    }
    if (options && options.justification) {
        textItem.justification = options.justification;
    } else {
        textItem.justification = Justification.LEFT;
    }
    if (options && options.rtl) {
        try {
            if (typeof Direction !== "undefined" && Direction.RIGHTTOLEFT) {
                textItem.direction = Direction.RIGHTTOLEFT;
            }
        } catch (err) {}
    } else {
        try {
            if (typeof Direction !== "undefined" && Direction.LEFTTORIGHT) {
                textItem.direction = Direction.LEFTTORIGHT;
            }
        } catch (err2) {}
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
    if (!options) options = {};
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
        if (filled || stroked) {
            var fillColor = color || getBlackColor();
            if (filled) {
                CURRENT_DOC.selection.fill(fillColor, ColorBlendMode.NORMAL, 100, false);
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
    }
    CURRENT_DOC.selection.deselect();
}

// ============================================================================
// HELPER FUNCTIONS - TYPOGRAPHY
// ============================================================================

function applyTextCase(text, caseType) {
    if (caseType === "UPPERCASE") return text.toUpperCase();
    if (caseType === "lowercase") return text.toLowerCase();
    return text; // Default
}

function loadSystemFonts(loadAll) {
    // Check cache
    if (cachedFontList && cachedAllFonts === loadAll) {
        return cachedFontList;
    }
    
    var fonts = [];
    var commonFonts = ["MyriadPro-Regular", "Arial-Black", "ArialMT", "TimesNewRomanPSMT", "Verdana", "Helvetica"];
    var fontCollection = app.fonts ? app.fonts : app.textFonts;
    
    if (!fontCollection) {
        return fonts;
    }
    
    if (loadAll || !app.textFonts) {
        // Load all system fonts (Photoshop prefers app.fonts)
        for (var i = 0; i < fontCollection.length; i++) {
            fonts.push(getFontIdentifier(fontCollection[i]));
        }
    } else {
        // Load common fonts only
        for (var i = 0; i < commonFonts.length; i++) {
            try {
                var fontRef = fontCollection.getByName ? fontCollection.getByName(commonFonts[i]) : null;
                if (fontRef) {
                    fonts.push(getFontIdentifier(fontRef));
                } else {
                    fonts.push(commonFonts[i]);
                }
            } catch (e) {
                // Font not available
            }
        }
        // Always include first font as fallback
        if (fonts.length === 0 && fontCollection.length > 0) {
            fonts.push(getFontIdentifier(fontCollection[0]));
        }
    }
    
    // Cache the result
    cachedFontList = fonts;
    cachedAllFonts = loadAll;
    
    return fonts;
}

function getFont(fontName) {
    if (app.fonts) {
        try {
            var psFont = app.fonts.getByName(fontName);
            var identifier = getFontIdentifier(psFont);
            if (identifier) return identifier;
        } catch (e) {
            // ignore
        }
        if (app.fonts.length > 0) {
            return getFontIdentifier(app.fonts[0]);
        }
        return fontName;
    }
    
    if (app.textFonts) {
        try {
            return app.textFonts.getByName(fontName);
        } catch (e2) {
            if (app.textFonts.length > 0) {
                return app.textFonts[0];
            }
        }
    }
    
    return fontName;
}

// ============================================================================
// HELPER FUNCTIONS - HOLIDAYS
// ============================================================================

function validateDate(dateStr) {
    var pattern = /^(\d{4})-(\d{2})-(\d{2})$/;
    var match = dateStr.match(pattern);
    
    if (!match) return false;
    
    var year = parseInt(match[1], 10);
    var month = parseInt(match[2], 10) - 1;
    var day = parseInt(match[3], 10);
    
    var date = new Date(year, month, day);
    
    return date.getFullYear() === year && 
           date.getMonth() === month && 
           date.getDate() === day;
}

function parseHolidaysFromText(text) {
    var lines = text.split('\n');
    var holidays = [];
    var errors = [];
    
    for (var i = 0; i < lines.length; i++) {
        var line = lines[i].replace(/^\s+|\s+$/g, ''); // trim
        if (line === '') continue;
        
        // Format: YYYY-MM-DD: Event Name
        var colonIndex = line.indexOf(':');
        if (colonIndex === -1) {
            errors.push("Line " + (i+1) + ": Missing colon separator");
            continue;
        }
        
        var dateStr = line.substring(0, colonIndex).replace(/^\s+|\s+$/g, '');
        var name = line.substring(colonIndex + 1).replace(/^\s+|\s+$/g, '');
        
        if (!validateDate(dateStr)) {
            errors.push("Line " + (i+1) + ": Invalid date format '" + dateStr + "'");
            continue;
        }
        
        if (name === '') {
            errors.push("Line " + (i+1) + ": Missing event name");
            continue;
        }
        
        holidays.push({date: dateStr, name: name});
    }
    
    return {holidays: holidays, errors: errors};
}

function parseCSV(text) {
    var lines = text.split('\n');
    var holidays = [];
    var errors = [];
    var startLine = 0;
    
    // Check if first line is header
    if (lines.length > 0) {
        var firstLine = lines[0].toLowerCase();
        if (firstLine.indexOf('date') !== -1 || firstLine.indexOf('event') !== -1) {
            startLine = 1;
        }
    }
    
    for (var i = startLine; i < lines.length; i++) {
        var line = lines[i].replace(/^\s+|\s+$/g, '');
        if (line === '') continue;
        
        var parts = line.split(',');
        if (parts.length < 2) {
            errors.push("Line " + (i+1) + ": Invalid CSV format");
            continue;
        }
        
        var dateStr = parts[0].replace(/^\s+|\s+$/g, '').replace(/"/g, '');
        var name = parts.slice(1).join(',').replace(/^\s+|\s+$/g, '').replace(/"/g, '');
        
        if (!validateDate(dateStr)) {
            errors.push("Line " + (i+1) + ": Invalid date format '" + dateStr + "'");
            continue;
        }
        
        if (name === '') {
            errors.push("Line " + (i+1) + ": Missing event name");
            continue;
        }
        
        holidays.push({date: dateStr, name: name});
    }
    
    return {holidays: holidays, errors: errors};
}

function importHolidaysFromFile() {
    var file = File.openDialog("Select holiday file (CSV or TXT)", "*.csv;*.txt;*.*");
    
    if (!file) return null;
    
    file.open('r');
    var content = file.read();
    file.close();
    
    var result;
    if (file.name.toLowerCase().indexOf('.csv') !== -1) {
        result = parseCSV(content);
    } else {
        result = parseHolidaysFromText(content);
    }
    
    return result;
}

// ============================================================================
// HELPER FUNCTIONS - SETTINGS PERSISTENCE
// ============================================================================

function getSettingsFilePath() {
    var scriptFile = new File($.fileName);
    var scriptFolder = scriptFile.parent;
    return scriptFolder.fsName + "/calenCreate_DefaultSettings.json";
}

function saveSettingsToFile(settings, filepath) {
    try {
        var file = new File(filepath);
        file.open('w');
        file.write(settingsToJSON(settings));
        file.close();
        return true;
    } catch (e) {
        alert("Error saving settings: " + e.message);
        return false;
    }
}

function loadSettingsFromFile(filepath) {
    try {
        var file = new File(filepath);
        if (!file.exists) return null;
        
        file.open('r');
        var content = file.read();
        file.close();
        
        return JSONToSettings(content);
    } catch (e) {
        alert("Error loading settings: " + e.message);
        return null;
    }
}

function settingsToJSON(settings) {
    // Simple JSON serialization for ExtendScript
    var json = "{\n";
    json += '  "year": ' + settings.year + ',\n';
    json += '  "language": "' + settings.language + '",\n';
    json += '  "rtl": ' + settings.rtl + ',\n';
    json += '  "showPreviousMonth": ' + settings.showPreviousMonth + ',\n';
    json += '  "startDay": ' + settings.startDay + ',\n';
    json += '  "layoutColumns": ' + settings.layoutColumns + ',\n';
    json += '  "layoutRows": ' + settings.layoutRows + ',\n';
    json += '  "hSpacing": ' + settings.hSpacing + ',\n';
    json += '  "vSpacing": ' + settings.vSpacing + ',\n';
    json += '  "showWeeks": ' + settings.showWeeks + ',\n';
    json += '  "weekendSaturday": ' + (settings.weekendSaturday !== false) + ',\n';
    json += '  "weekendSunday": ' + (settings.weekendSunday !== false) + ',\n';
    json += '  "dateRowSpacing": ' + (settings.dateRowSpacing || 18) + ',\n';
    json += '  "dateColSpacing": ' + (settings.dateColSpacing || 28) + ',\n';
    json += '  "monthTitleAlignment": "' + (settings.monthTitleAlignment || "center") + '",\n';
    json += '  "showMonthNumber": ' + (settings.showMonthNumber === true) + ',\n';
    json += '  "colorHolidayDates": ' + (settings.colorHolidayDates !== false) + ',\n';
    json += '  "showHolidayList": ' + settings.showHolidayList + ',\n';
    json += '  "holidayListTitle": "' + settings.holidayListTitle + '",\n';
    json += '  "holidayListColumns": ' + settings.holidayListColumns + ',\n';
    json += '  "holidayListColSpacing": ' + settings.holidayListColSpacing + ',\n';
    json += '  "holidayListPosition": "' + (settings.holidayListPosition || "bottom") + '",\n';
    json += '  "designOptions": ' + designOptionsToJSON(settings.designOptions || {}) + ',\n';
    json += '  "customMonths": ' + arrayToJSON(settings.customMonths) + ',\n';
    json += '  "customDays": ' + arrayToJSON(settings.customDays) + ',\n';
    json += '  "holidays": ' + holidaysToJSON(settings.holidays) + ',\n';
    json += '  "typography": ' + typographyToJSON(settings.typography) + ',\n';
    json += '  "colors": ' + colorsToJSON(settings.colors) + '\n';
    json += "}";
    return json;
}

function arrayToJSON(arr) {
    var json = "[";
    for (var i = 0; i < arr.length; i++) {
        if (i > 0) json += ", ";
        json += '"' + arr[i] + '"';
    }
    json += "]";
    return json;
}

function holidaysToJSON(holidays) {
    var json = "[";
    for (var i = 0; i < holidays.length; i++) {
        if (i > 0) json += ", ";
        json += '{"date": "' + holidays[i].date + '", "name": "' + holidays[i].name + '"}';
    }
    json += "]";
    return json;
}

function typographyToJSON(typo) {
    var json = "{\n";
    json += '    "yearTitle": {"font": "' + typo.yearTitle.font + '", "size": ' + typo.yearTitle.size + ', "textCase": "' + typo.yearTitle.textCase + '"},\n';
    json += '    "monthTitles": {"font": "' + typo.monthTitles.font + '", "size": ' + typo.monthTitles.size + ', "textCase": "' + typo.monthTitles.textCase + '"},\n';
    json += '    "dayNames": {"font": "' + typo.dayNames.font + '", "size": ' + typo.dayNames.size + ', "textCase": "' + typo.dayNames.textCase + '"},\n';
    json += '    "dates": {"font": "' + typo.dates.font + '", "size": ' + typo.dates.size + '},\n';
    json += '    "holidayListTitle": {"font": "' + typo.holidayListTitle.font + '", "size": ' + typo.holidayListTitle.size + ', "textCase": "' + typo.holidayListTitle.textCase + '"},\n';
    json += '    "holidayListText": {"font": "' + typo.holidayListText.font + '", "size": ' + typo.holidayListText.size + '}\n';
    json += "  }";
    return json;
}

function colorsToJSON(colors) {
    var json = "{\n";
    json += '    "yearTitle": "' + colors.yearTitle + '",\n';
    json += '    "monthTitle": "' + colors.monthTitle + '",\n';
    json += '    "dayNames": "' + colors.dayNames + '",\n';
    json += '    "weekendDayName": "' + colors.weekendDayName + '",\n';
    json += '    "dates": "' + colors.dates + '",\n';
    json += '    "weekendColor": "' + colors.weekendColor + '",\n';
    json += '    "otherMonthDays": "' + colors.otherMonthDays + '",\n';
    json += '    "holidayDayColor": "' + colors.holidayDayColor + '",\n';
    json += '    "listTitleColor": "' + colors.listTitleColor + '",\n';
    json += '    "listDateColor": "' + colors.listDateColor + '",\n';
    json += '    "listNameColor": "' + colors.listNameColor + '"\n';
    json += "  }";
    return json;
}

function designOptionsToJSON(options) {
    var json = "{\n";
    json += '    "presetName": "' + (options.presetName || "Custom") + '",\n';
    json += '    "monthBoxed": ' + (options.monthBoxed === true) + ',\n';
    json += '    "boxedCornerStyle": "' + (options.boxedCornerStyle || "rounded") + '",\n';
    json += '    "headerStyle": "' + (options.headerStyle || "classic") + '",\n';
    json += '    "weekSeparator": ' + (options.weekSeparator === true) + ',\n';
    json += '    "weekStyle": "' + (options.weekStyle || "none") + '",\n';
    json += '    "dateStyle": "' + (options.dateStyle || "none") + '"\n';
    json += "  }";
    return json;
}

function JSONToSettings(jsonStr) {
    // Simple JSON parsing for ExtendScript
    try {
        var settings = eval('(' + jsonStr + ')');
        return settings;
    } catch (e) {
        throw new Error("Invalid JSON format");
    }
}

// ============================================================================
// HELPER FUNCTIONS - CALENDAR LOGIC
// ============================================================================

function getPreviousMonthDays(year, month, startDay) {
    var firstDay = new Date(year, month, 1);
    var dayOfWeek = firstDay.getDay();
    var offset = (dayOfWeek - startDay + 7) % 7;
    
    var days = [];
    if (offset > 0) {
        var prevMonth = month - 1;
        var prevYear = year;
        if (prevMonth < 0) {
            prevMonth = 11;
            prevYear--;
        }
        var daysInPrevMonth = new Date(prevYear, prevMonth + 1, 0).getDate();
        
        for (var i = offset - 1; i >= 0; i--) {
            var day = daysInPrevMonth - i;
            days.push({day: day, month: prevMonth, year: prevYear});
        }
    }
    
    return days;
}

function getNextMonthDays(year, month, daysInMonth, startDay) {
    var lastDay = new Date(year, month, daysInMonth);
    var dayOfWeek = lastDay.getDay();
    var offset = (6 - ((dayOfWeek - startDay + 7) % 7));
    
    var days = [];
    if (offset > 0 && offset < 7) {
        var nextMonth = month + 1;
        var nextYear = year;
        if (nextMonth > 11) {
            nextMonth = 0;
            nextYear++;
        }
        
        for (var i = 1; i <= offset; i++) {
            days.push({day: i, month: nextMonth, year: nextYear});
        }
    }
    
    return days;
}

function getWeekNumber(d) {
    d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
    var yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    var weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    return weekNo;
}

function getHolidaysForDate(year, month, day, holidays) {
    var dateStr = year + "-" + padZero(month + 1) + "-" + padZero(day);
    var result = [];
    
    for (var i = 0; i < holidays.length; i++) {
        if (holidays[i].date === dateStr) {
            result.push(holidays[i]);
        }
    }
    
    return result;
}

function padZero(num) {
    return (num < 10 ? "0" : "") + num;
}

// ============================================================================
// HELPER FUNCTIONS - DRAWING
// ============================================================================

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
    // Approximate rounded rectangle by standard rectangle for now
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
        if (!target && doc.layers) {
            try {
                target = doc.layers.getByName(PREVIEW_LAYER_NAME);
            } catch (err3) {}
        }
        if (target) {
            target.remove();
            if (app.redraw) {
                app.redraw();
            }
        }
    } catch (e) {}
}

// ============================================================================
// COLOR PICKER DIALOG
// ============================================================================

function showColorPicker(currentHex) {
    var colorDialog = new Window("dialog", "Color Picker");
    colorDialog.orientation = "column";
    colorDialog.alignChildren = ["fill", "top"];
    colorDialog.spacing = 10;
    colorDialog.margins = 15;
    
    var rgb = hexToRGB(currentHex);
    var selectedColor = currentHex;
    
    // Color preview
    var previewGroup = colorDialog.add("group");
    previewGroup.alignment = ["center", "top"];
    var previewPanel = previewGroup.add("panel", undefined, "Preview");
    previewPanel.preferredSize = [100, 60];
    function updatePreviewPanel(hex) {
        var rgbVal = hexToRGB(hex);
        if (!rgbVal || rgbVal.length !== 3) rgbVal = [0, 0, 0];
        previewPanel.graphics.backgroundColor = previewPanel.graphics.newBrush(
            previewPanel.graphics.BrushType.SOLID_COLOR, rgbVal
        );
    }
    
    // Preset colors grid
    var presetsPanel = colorDialog.add("panel", undefined, "Preset Colors");
    presetsPanel.orientation = "column";
    presetsPanel.alignChildren = ["fill", "top"];
    
    var presetColors = [
        ["#FF0000", "#FF6600", "#FFCC00", "#00FF00", "#00FFFF", "#0000FF", "#9900FF", "#FF00FF"],
        ["#CC0000", "#CC5200", "#CC9900", "#00CC00", "#00CCCC", "#0000CC", "#7700CC", "#CC00CC"],
        ["#990000", "#994000", "#997300", "#009900", "#009999", "#000099", "#5C0099", "#990099"],
        ["#000000", "#333333", "#666666", "#999999", "#CCCCCC", "#FFFFFF", "#800000", "#008000"]
    ];
    
    for (var row = 0; row < presetColors.length; row++) {
        var rowGroup = presetsPanel.add("group");
        rowGroup.spacing = 2;
        for (var col = 0; col < presetColors[row].length; col++) {
            var colorBtn = rowGroup.add("button", undefined, "");
            colorBtn.preferredSize = [25, 25];
            colorBtn.colorValue = presetColors[row][col];
            colorBtn.onClick = function() {
                selectedColor = this.colorValue;
                hexInput.text = selectedColor;
                updateSliders();
                updatePreviewPanel(selectedColor);
            };
        }
    }
    
    // RGB Sliders
    var slidersPanel = colorDialog.add("panel", undefined, "RGB Values");
    slidersPanel.orientation = "column";
    slidersPanel.alignChildren = ["fill", "top"];
    
    function createSlider(parent, label, value) {
        var g = parent.add("group");
        g.add("statictext", undefined, label + ":").preferredSize = [20, 20];
        var slider = g.add("slider", undefined, value, 0, 255);
        slider.preferredSize = [200, 20];
        var valueText = g.add("edittext", undefined, Math.round(value));
        valueText.characters = 4;
        
        slider.onChanging = function() {
            valueText.text = Math.round(this.value);
            updateFromSliders();
        };
        
        valueText.onChange = function() {
            var val = parseInt(this.text, 10);
            if (!isNaN(val) && val >= 0 && val <= 255) {
                slider.value = val;
                updateFromSliders();
            }
        };
        
        return {slider: slider, text: valueText};
    }
    
    var rSlider = createSlider(slidersPanel, "R", Math.round(rgb[0] * 255));
    var gSlider = createSlider(slidersPanel, "G", Math.round(rgb[1] * 255));
    var bSlider = createSlider(slidersPanel, "B", Math.round(rgb[2] * 255));
    
    // Hex input
    var hexGroup = colorDialog.add("group");
    hexGroup.add("statictext", undefined, "Hex:");
    var hexInput = hexGroup.add("edittext", undefined, currentHex);
    hexInput.characters = 10;
    
    hexInput.onChange = function() {
        var validation = validateHexColor(this.text);
        if (validation.valid) {
            selectedColor = validation.hex;
            updateSliders();
            updatePreviewPanel(selectedColor);
        }
    };
    
    function updateSliders() {
        var rgb = hexToRGB(selectedColor);
        rSlider.slider.value = Math.round(rgb[0] * 255);
        rSlider.text.text = Math.round(rgb[0] * 255);
        gSlider.slider.value = Math.round(rgb[1] * 255);
        gSlider.text.text = Math.round(rgb[1] * 255);
        bSlider.slider.value = Math.round(rgb[2] * 255);
        bSlider.text.text = Math.round(rgb[2] * 255);
        updatePreviewPanel(selectedColor);
    }
    
    function updateFromSliders() {
        var r = Math.round(rSlider.slider.value);
        var g = Math.round(gSlider.slider.value);
        var b = Math.round(bSlider.slider.value);
        
        var hex = "#" + 
            (r < 16 ? "0" : "") + r.toString(16).toUpperCase() +
            (g < 16 ? "0" : "") + g.toString(16).toUpperCase() +
            (b < 16 ? "0" : "") + b.toString(16).toUpperCase();
        
        selectedColor = hex;
        hexInput.text = hex;
        updatePreviewPanel(selectedColor);
    }
    
    // Buttons
    var btnGroup = colorDialog.add("group");
    btnGroup.alignment = ["center", "bottom"];
    var okBtn = btnGroup.add("button", undefined, "OK", {name: "ok"});
    var cancelBtn = btnGroup.add("button", undefined, "Cancel");
    
    okBtn.onClick = function() {
        colorDialog.close(1);
    };
    
    cancelBtn.onClick = function() {
        colorDialog.close(0);
    };
    
    colorDialog.center();
    updatePreviewPanel(selectedColor);
    var result = colorDialog.show();
    
    if (result === 1) {
        return selectedColor;
    }
    return null;
}

// ============================================================================
// MAIN UI FUNCTION
// ============================================================================

function showSettingsDialog() {
    var doc = app.activeDocument;
    var settings = getDefaultSettings();
    
    // Try to load saved default settings
    var savedSettings = loadSettingsFromFile(getSettingsFilePath());
    if (savedSettings) {
        settings = savedSettings;
    }
    
    // Create dialog
    var dialog = new Window("dialog", SCRIPT_NAME);
    dialog.orientation = "column";
    dialog.alignChildren = ["fill", "top"];
    dialog.spacing = 10;
    dialog.margins = 15;
    
    // Create tabbed panel
    var tabGroup = dialog.add("tabbedpanel");
    tabGroup.alignChildren = ["fill", "fill"];
    tabGroup.preferredSize = [720, 480];
    
    // ========================================================================
    // TAB 1: GENERAL
    // ========================================================================
    
    var generalTab = tabGroup.add("tab", undefined, "General");
    generalTab.orientation = "column";
    generalTab.alignChildren = ["fill", "top"];
    generalTab.spacing = 8;
    generalTab.margins = 10;
    
    // Row 1: Year + Language + Start Day
    var row1 = generalTab.add("group");
    row1.orientation = "row";
    row1.add("statictext", undefined, "Year:").preferredSize = [45, 20];
    var yearInput = row1.add("edittext", undefined, settings.year);
    yearInput.characters = 6;
    
    row1.add("statictext", undefined, "     Language Preset:").preferredSize = [115, 20];
    var langNames = [];
    for (var key in LANGUAGES) { langNames.push(key); }
    var langDropdown = row1.add("dropdownlist", undefined, langNames);
    langDropdown.selection = 0;
    for (var i = 0; i < langNames.length; i++) {
        if (langNames[i] === settings.language) {
            langDropdown.selection = i;
            break;
        }
    }
    
    // Row 2: Checkboxes - FIXED with explicit preferredSize
    var row2 = generalTab.add("group");
    row2.orientation = "row";
    row2.alignChildren = ["left", "center"];
    
    var rtlCheckbox = row2.add("checkbox", undefined, "Right-to-Left Direction");
    rtlCheckbox.preferredSize = [200, 24];
    rtlCheckbox.size = [200, 24];
    rtlCheckbox.value = settings.rtl;
    
    var showPrevMonthCheckbox = row2.add("checkbox", undefined, "Show days from previous month");
    showPrevMonthCheckbox.preferredSize = [230, 24];
    showPrevMonthCheckbox.size = [230, 24];
    showPrevMonthCheckbox.value = settings.showPreviousMonth;
    
    var showWeeksCheckbox = row2.add("checkbox", undefined, "Show Week Numbers");
    showWeeksCheckbox.preferredSize = [170, 24];
    showWeeksCheckbox.size = [170, 24];
    showWeeksCheckbox.value = settings.showWeeks;
    
    // Row 3: Start Day + Weekend Options
    var row3 = generalTab.add("group");
    row3.orientation = "row";
    row3.add("statictext", undefined, "First Day of Week:").preferredSize = [130, 20];
    var startDayDropdown = row3.add("dropdownlist", undefined, 
        ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]);
    startDayDropdown.selection = settings.startDay;
    
    row3.add("statictext", undefined, "     Weekend Days:").preferredSize = [100, 20];
    var weekendSatCheck = row3.add("checkbox", undefined, "Sat");
    weekendSatCheck.preferredSize = [50, 22];
    weekendSatCheck.value = settings.weekendSaturday !== false;
    var weekendSunCheck = row3.add("checkbox", undefined, "Sun");
    weekendSunCheck.preferredSize = [50, 22];
    weekendSunCheck.value = settings.weekendSunday !== false;
    
    // 12-Month Layout - compact inline
    var layoutPanel = generalTab.add("panel", undefined, "Layout & Spacing");
    layoutPanel.orientation = "column";
    layoutPanel.alignChildren = ["left", "top"];
    layoutPanel.spacing = 6;
    layoutPanel.margins = [10, 12, 10, 10];
    
    // Row 1: Grid layout
    var layoutRow1 = layoutPanel.add("group");
    layoutRow1.orientation = "row";
    layoutRow1.add("statictext", undefined, "Columns:").preferredSize = [55, 20];
    var columnsInput = layoutRow1.add("edittext", undefined, settings.layoutColumns);
    columnsInput.characters = 3;
    
    layoutRow1.add("statictext", undefined, "Rows:").preferredSize = [40, 20];
    var rowsInput = layoutRow1.add("edittext", undefined, settings.layoutRows);
    rowsInput.characters = 3;
    
    layoutRow1.add("statictext", undefined, "H Spacing:").preferredSize = [70, 20];
    var hSpacingInput = layoutRow1.add("edittext", undefined, settings.hSpacing);
    hSpacingInput.characters = 4;
    
    layoutRow1.add("statictext", undefined, "V Spacing:").preferredSize = [70, 20];
    var vSpacingInput = layoutRow1.add("edittext", undefined, settings.vSpacing);
    vSpacingInput.characters = 4;
    
    // Row 2: Date cell spacing
    var layoutRow2 = layoutPanel.add("group");
    layoutRow2.orientation = "row";
    layoutRow2.add("statictext", undefined, "Date Row Spacing:").preferredSize = [110, 20];
    var dateRowSpacingInput = layoutRow2.add("edittext", undefined, settings.dateRowSpacing);
    dateRowSpacingInput.characters = 4;
    
    layoutRow2.add("statictext", undefined, "Date Col Spacing:").preferredSize = [105, 20];
    var dateColSpacingInput = layoutRow2.add("edittext", undefined, settings.dateColSpacing);
    dateColSpacingInput.characters = 4;
    
    // Row 3: Month Title Options
    var layoutRow3 = layoutPanel.add("group");
    layoutRow3.orientation = "row";
    layoutRow3.add("statictext", undefined, "Month Title Align:").preferredSize = [110, 20];
    var monthAlignDropdown = layoutRow3.add("dropdownlist", undefined, ["Left", "Center", "Right"]);
    monthAlignDropdown.preferredSize = [80, 22];
    if (settings.monthTitleAlignment === "left") {
        monthAlignDropdown.selection = 0;
    } else if (settings.monthTitleAlignment === "right") {
        monthAlignDropdown.selection = 2;
    } else {
        monthAlignDropdown.selection = 1; // center default
    }
    
    var showMonthNumCheck = layoutRow3.add("checkbox", undefined, "Show Month Number (01, 02...)");
    showMonthNumCheck.preferredSize = [200, 22];
    showMonthNumCheck.value = settings.showMonthNumber === true;
    
    // Advanced Design Options Panel
    var currentDesignOptions = settings.designOptions || {};
    var designPanel = generalTab.add("panel", undefined, "Advanced Design Mix & Match");
    designPanel.orientation = "column";
    designPanel.alignChildren = ["left", "top"];
    designPanel.spacing = 8;
    designPanel.margins = [10, 12, 10, 10];
    
    var designPresets = [
        {name: "Custom"},
        {name: "Classic Minimal", options: {monthBoxed: false, boxedCornerStyle: "rounded", headerStyle: "classic", weekSeparator: false, weekStyle: "none", dateStyle: "none"}},
        {name: "Notebook Grid", options: {monthBoxed: false, boxedCornerStyle: "rounded", headerStyle: "classic", weekSeparator: false, weekStyle: "horizontal", dateStyle: "none"}},
        {name: "Bold Grid", options: {monthBoxed: true, boxedCornerStyle: "sharp", headerStyle: "headerBlock", weekSeparator: true, weekStyle: "fullGrid", dateStyle: "circle"}},
        {name: "Bubble Pop", options: {monthBoxed: false, boxedCornerStyle: "rounded", headerStyle: "classic", weekSeparator: false, weekStyle: "none", dateStyle: "bubble"}},
        {name: "Ribbon Accent", options: {monthBoxed: false, boxedCornerStyle: "rounded", headerStyle: "underline", weekSeparator: false, weekStyle: "none", dateStyle: "none"}}
    ];
    
    var presetNames = [];
    for (var presetIndex = 0; presetIndex < designPresets.length; presetIndex++) {
        presetNames.push(designPresets[presetIndex].name);
    }
    
    var presetDropdown = designPanel.add("dropdownlist", undefined, presetNames);
    presetDropdown.preferredSize = [220, 22];
    
    var cautionText = designPanel.add("statictext", undefined, "Caution: Combining multiple effects changes stacking order. Reset layout if elements overlap.", {multiline: true});
    cautionText.preferredSize = [660, 30];
    cautionText.graphics.foregroundColor = cautionText.graphics.newPen(cautionText.graphics.PenType.SOLID_COLOR, [1, 0.5, 0], 1);
    
    var presetLock = false;
    function markCustomPreset() {
        if (presetLock) return;
        if (!presetDropdown.selection || presetDropdown.selection.index !== 0) {
            presetLock = true;
            presetDropdown.selection = 0;
            presetLock = false;
        }
    }
    
    function setPresetSelectionByName(name) {
        var found = false;
        for (var i = 0; i < designPresets.length; i++) {
            if (designPresets[i].name === name) {
                presetLock = true;
                presetDropdown.selection = i;
                presetLock = false;
                found = true;
                break;
            }
        }
        if (!found) {
            presetLock = true;
            presetDropdown.selection = 0;
            presetLock = false;
        }
    }
    
    // Month category
    var monthDesignGroup = designPanel.add("group");
    monthDesignGroup.orientation = "row";
    var monthBoxCheck = monthDesignGroup.add("checkbox", undefined, "Boxed Month");
    monthBoxCheck.value = currentDesignOptions.monthBoxed === true;
    var boxCornerDropdown = monthDesignGroup.add("dropdownlist", undefined, ["Rounded", "Sharp"]);
    boxCornerDropdown.preferredSize = [90, 22];
    boxCornerDropdown.selection = (currentDesignOptions.boxedCornerStyle === "sharp") ? 1 : 0;
    boxCornerDropdown.enabled = monthBoxCheck.value;
    
    // Header category
    var headerGroup = designPanel.add("group");
    headerGroup.orientation = "row";
    headerGroup.add("statictext", undefined, "Header Style:").preferredSize = [100, 20];
    var headerDropdown = headerGroup.add("dropdownlist", undefined, ["Classic", "Underline", "Header Block"]);
    headerDropdown.preferredSize = [150, 22];
    var headerStyleValue = currentDesignOptions.headerStyle || "classic";
    if (headerStyleValue === "underline") headerDropdown.selection = 1;
    else if (headerStyleValue === "headerBlock") headerDropdown.selection = 2;
    else headerDropdown.selection = 0;
    
    var weekSeparatorCheck = headerGroup.add("checkbox", undefined, "Week Separator (requires Week Numbers)");
    weekSeparatorCheck.value = currentDesignOptions.weekSeparator === true;
    weekSeparatorCheck.enabled = showWeeksCheckbox.value;
    weekSeparatorCheck.helpTip = "Adds a divider between week numbers and the calendar when Week Numbers are visible.";
    
    showWeeksCheckbox.onClick = function() {
        weekSeparatorCheck.enabled = this.value;
        if (!this.value) weekSeparatorCheck.value = false;
        markCustomPreset();
    };
    
    // Week category
    var weekGroup = designPanel.add("group");
    weekGroup.orientation = "row";
    weekGroup.add("statictext", undefined, "Week Grid Lines:").preferredSize = [100, 20];
    var weekStyleDropdown = weekGroup.add("dropdownlist", undefined, ["None", "Horizontal Lines", "Vertical Lines", "Full Grid"]);
    weekStyleDropdown.preferredSize = [180, 22];
    var weekStyleValue = currentDesignOptions.weekStyle || "none";
    if (weekStyleValue === "horizontal") weekStyleDropdown.selection = 1;
    else if (weekStyleValue === "vertical") weekStyleDropdown.selection = 2;
    else if (weekStyleValue === "fullGrid") weekStyleDropdown.selection = 3;
    else weekStyleDropdown.selection = 0;
    
    // Date category (radio selection)
    var dateStyleRow = designPanel.add("group");
    dateStyleRow.orientation = "row";
    var dateStyleOptions = [
        {label: "Dates: None", value: "none"},
        {label: "Bubble", value: "bubble"},
        {label: "Circle Outline", value: "circle"},
        {label: "Checkerboard", value: "checkerboard"}
    ];
    var dateStyleRadios = [];
    var currentDateStyle = currentDesignOptions.dateStyle || "none";
    for (var ds = 0; ds < dateStyleOptions.length; ds++) {
        var dsRadio = dateStyleRow.add("radiobutton", undefined, dateStyleOptions[ds].label);
        dsRadio.value = (dateStyleOptions[ds].value === currentDateStyle);
        dsRadio.designValue = dateStyleOptions[ds].value;
        dsRadio.onClick = function() {
            if (this.value) {
                markCustomPreset();
            }
        };
        dateStyleRadios.push(dsRadio);
    }
    setDateStyle(currentDateStyle);
    
    function getSelectedDateStyle() {
        for (var i = 0; i < dateStyleRadios.length; i++) {
            if (dateStyleRadios[i].value) {
                return dateStyleRadios[i].designValue;
            }
        }
        return "none";
    }
    
    function setDateStyle(value) {
        for (var i = 0; i < dateStyleRadios.length; i++) {
            dateStyleRadios[i].value = (dateStyleRadios[i].designValue === value);
        }
    }
    
    // Month number styles
    function setHeaderStyleDropdown(value) {
        if (value === "underline") headerDropdown.selection = 1;
        else if (value === "headerBlock") headerDropdown.selection = 2;
        else headerDropdown.selection = 0;
    }
    
    function setWeekStyleDropdown(value) {
        if (value === "horizontal") weekStyleDropdown.selection = 1;
        else if (value === "vertical") weekStyleDropdown.selection = 2;
        else if (value === "fullGrid") weekStyleDropdown.selection = 3;
        else weekStyleDropdown.selection = 0;
    }
    
    function applyDesignOptionsToControls(options) {
        var opts = options || {};
        monthBoxCheck.value = opts.monthBoxed === true;
        boxCornerDropdown.selection = (opts.boxedCornerStyle === "sharp") ? 1 : 0;
        boxCornerDropdown.enabled = monthBoxCheck.value;
        setHeaderStyleDropdown(opts.headerStyle || "classic");
        weekSeparatorCheck.enabled = showWeeksCheckbox.value;
        if (showWeeksCheckbox.value) {
            weekSeparatorCheck.value = opts.weekSeparator === true;
        } else {
            weekSeparatorCheck.value = false;
        }
        setWeekStyleDropdown(opts.weekStyle || "none");
        setDateStyle(opts.dateStyle || "none");
        setPresetSelectionByName(opts.presetName || "Custom");
    }
    
    applyDesignOptionsToControls(currentDesignOptions);
    
    function applyPresetConfiguration(preset) {
        if (!preset || !preset.options) return;
        var presetOptions = {};
        for (var key in preset.options) {
            presetOptions[key] = preset.options[key];
        }
        presetOptions.presetName = preset.name;
        presetLock = true;
        applyDesignOptionsToControls(presetOptions);
        presetLock = false;
    }
    
    presetDropdown.onChange = function() {
        if (!this.selection || this.selection.index === 0) return;
        var preset = designPresets[this.selection.index];
        applyPresetConfiguration(preset);
    };
    
    function onDesignControlChanged() {
        markCustomPreset();
    }
    
    monthBoxCheck.onClick = function() {
        boxCornerDropdown.enabled = this.value;
        onDesignControlChanged();
    };
    boxCornerDropdown.onChange = onDesignControlChanged;
    headerDropdown.onChange = onDesignControlChanged;
    weekSeparatorCheck.onClick = onDesignControlChanged;
    weekStyleDropdown.onChange = onDesignControlChanged;
    // ========================================================================
    // TAB 2: DAY & MONTH NAMES
    // ========================================================================
    
    var namesTab = tabGroup.add("tab", undefined, "Day & Month Names");
    namesTab.orientation = "column";
    namesTab.alignChildren = ["fill", "top"];
    namesTab.spacing = 8;
    namesTab.margins = 10;
    
    // Month Names - 3 columns x 4 rows
    namesTab.add("statictext", undefined, "Month Names");
    var monthPanel = namesTab.add("group");
    monthPanel.orientation = "row";
    monthPanel.alignChildren = ["left", "top"];
    monthPanel.spacing = 10;
    
    var monthInputs = [];
    var monthTempInputs = [];
    
    for (var col = 0; col < 3; col++) {
        var monthCol = monthPanel.add("group");
        monthCol.orientation = "column";
        monthCol.spacing = 5;
        
        for (var row = 0; row < 4; row++) {
            var idx = col * 4 + row;
            var mGroup = monthCol.add("group");
            mGroup.orientation = "row";
            mGroup.add("statictext", undefined, "Month " + (idx + 1) + ":").preferredSize = [65, 20];
            var mInput = mGroup.add("edittext", undefined, settings.customMonths[idx]);
            mInput.characters = 12;
            monthTempInputs[idx] = mInput;
        }
    }
    
    for (var i = 0; i < 12; i++) {
        monthInputs[i] = monthTempInputs[i];
    }
    
    // Day Names - single row with labels
    namesTab.add("statictext", undefined, "Day Names (single letters - S M T W T F S)");
    var dayRow = namesTab.add("group");
    dayRow.orientation = "row";
    dayRow.spacing = 8;
    
    var dayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    var dayInputs = [];
    
    for (var i = 0; i < 7; i++) {
        var dGroup = dayRow.add("group");
        dGroup.orientation = "column";
        dGroup.spacing = 2;
        dGroup.add("statictext", undefined, dayLabels[i]).preferredSize = [35, 16];
        var dInput = dGroup.add("edittext", undefined, settings.customDays[i]);
        dInput.characters = 3;
        dayInputs[i] = dInput;
    }
    
    // Update names when language changes
    langDropdown.onChange = function() {
        var langData = LANGUAGES[this.selection.text];
        for (var i = 0; i < 12; i++) {
            monthInputs[i].text = langData.months[i];
        }
        for (var i = 0; i < 7; i++) {
            dayInputs[i].text = langData.days[i];
        }
    };
    
    // ========================================================================
    // TAB 3: HOLIDAYS & EVENTS
    // ========================================================================
    
    var holidaysTab = tabGroup.add("tab", undefined, "Holidays & Events");
    holidaysTab.orientation = "column";
    holidaysTab.alignChildren = ["fill", "top"];
    holidaysTab.spacing = 10;
    holidaysTab.margins = 10;
    
    holidaysTab.add("statictext", undefined, 
        "Holiday dates are automatically colored on the calendar. Format: YYYY-MM-DD: Event Name");
    
    var importHolidayBtn = holidaysTab.add("button", undefined, "Import Holidays from CSV/TXT...");
    
    var holidayText = holidaysTab.add("edittext", undefined, "", {multiline: true, scrolling: true});
    holidayText.preferredSize = [640, 150];
    
    // Convert existing holidays to text
    var holidayStr = "";
    for (var i = 0; i < settings.holidays.length; i++) {
        holidayStr += settings.holidays[i].date + ": " + settings.holidays[i].name + "\n";
    }
    holidayText.text = holidayStr;
    
    importHolidayBtn.onClick = function() {
        var result = importHolidaysFromFile();
        if (result) {
            if (result.errors.length > 0) {
                alert("Import completed with " + result.errors.length + " errors:\n\n" + 
                      result.errors.slice(0, 10).join("\n") + 
                      (result.errors.length > 10 ? "\n... and " + (result.errors.length - 10) + " more" : ""));
            }
            
            if (result.holidays.length > 0) {
                var newText = "";
                for (var i = 0; i < result.holidays.length; i++) {
                    newText += result.holidays[i].date + ": " + result.holidays[i].name + "\n";
                }
                holidayText.text += (holidayText.text ? "\n" : "") + newText;
            }
        }
    };
    
    // Holiday Date Coloring
    var holidayColorPanel = holidaysTab.add("panel", undefined, "Holiday Date Display");
    holidayColorPanel.orientation = "column";
    holidayColorPanel.alignChildren = ["left", "top"];
    holidayColorPanel.spacing = 8;
    holidayColorPanel.margins = 10;
    
    var colorHolidayDatesCheck = holidayColorPanel.add("checkbox", undefined, "Color holiday dates on calendar");
    colorHolidayDatesCheck.preferredSize = [300, 22];
    colorHolidayDatesCheck.value = settings.colorHolidayDates !== false;
    
    // Holiday List Formatting
    var holidayFormatPanel = holidaysTab.add("panel", undefined, "Optional: Holiday List on Calendar");
    holidayFormatPanel.orientation = "column";
    holidayFormatPanel.alignChildren = ["left", "top"];
    holidayFormatPanel.spacing = 8;
    holidayFormatPanel.margins = 10;
    
    var showHolidayListCheck = holidayFormatPanel.add("checkbox", undefined, "Show Holiday List (in addition to colored dates)");
    showHolidayListCheck.preferredSize = [350, 22];
    showHolidayListCheck.value = settings.showHolidayList;
    
    var hfGroup1 = holidayFormatPanel.add("group");
    hfGroup1.orientation = "row";
    hfGroup1.add("statictext", undefined, "List Title:").preferredSize = [80, 20];
    var holidayListTitleInput = hfGroup1.add("edittext", undefined, settings.holidayListTitle);
    holidayListTitleInput.characters = 20;
    
    hfGroup1.add("statictext", undefined, "Columns:").preferredSize = [60, 20];
    var holidayColsInput = hfGroup1.add("edittext", undefined, settings.holidayListColumns);
    holidayColsInput.characters = 4;
    
    hfGroup1.add("statictext", undefined, "Col Spacing:").preferredSize = [80, 20];
    var holidayColSpacingInput = hfGroup1.add("edittext", undefined, settings.holidayListColSpacing);
    holidayColSpacingInput.characters = 5;
    
    var hfGroup2 = holidayFormatPanel.add("group");
    hfGroup2.orientation = "row";
    hfGroup2.add("statictext", undefined, "List Position:").preferredSize = [80, 20];
    var holidayListPositionDropdown = hfGroup2.add("dropdownlist", undefined, ["Left", "Top", "Bottom"]);
    holidayListPositionDropdown.preferredSize = [100, 22];
    // Set initial selection based on settings
    if (settings.holidayListPosition === "left") {
        holidayListPositionDropdown.selection = 0;
    } else if (settings.holidayListPosition === "top") {
        holidayListPositionDropdown.selection = 1;
    } else {
        holidayListPositionDropdown.selection = 2; // bottom is default
    }
    
    // ========================================================================
    // TAB 4: TYPOGRAPHY
    // ========================================================================
    
    var typoTab = tabGroup.add("tab", undefined, "Typography");
    typoTab.orientation = "column";
    typoTab.alignChildren = ["fill", "top"];
    typoTab.spacing = 8;
    typoTab.margins = 10;
    
    var loadAllFontsCheck = typoTab.add("checkbox", undefined, 
        "Load all system fonts (may be slow with many fonts)");
    loadAllFontsCheck.preferredSize = [400, 22];
    loadAllFontsCheck.value = settings.loadAllFonts;
    
    var fontList = loadSystemFonts(settings.loadAllFonts);
    
    loadAllFontsCheck.onClick = function() {
        if (this.value) {
            if (confirm("Loading all system fonts may take a moment. Continue?")) {
                fontList = loadSystemFonts(true);
                updateFontDropdowns();
            } else {
                this.value = false;
            }
        } else {
            fontList = loadSystemFonts(false);
            updateFontDropdowns();
        }
    };
    
    // Use listbox for scrollable font selection when many fonts
    function createTypoGroup(parent, label, typoSettings, hasCase) {
        var panel = parent.add("group");
        panel.orientation = "column";
        panel.alignChildren = ["left", "top"];
        panel.spacing = 3;
        
        panel.add("statictext", undefined, label);
        
        var g1 = panel.add("group");
        g1.orientation = "row";
        g1.add("statictext", undefined, "Font:").preferredSize = [40, 20];
        
        // Use listbox for scrollable font selection
        var fontDrop;
        if (fontList.length > 20) {
            fontDrop = g1.add("listbox", undefined, fontList, {multiselect: false});
            fontDrop.preferredSize = [150, 80];
        } else {
            fontDrop = g1.add("dropdownlist", undefined, fontList);
            fontDrop.preferredSize = [150, 22];
        }
        
        for (var i = 0; i < fontList.length; i++) {
            if (fontList[i] === typoSettings.font) {
                fontDrop.selection = i;
                break;
            }
        }
        if (!fontDrop.selection && fontList.length > 0) fontDrop.selection = 0;
        
        var g2 = panel.add("group");
        g2.orientation = "row";
        g2.add("statictext", undefined, "Size:").preferredSize = [40, 20];
        var sizeInput = g2.add("edittext", undefined, typoSettings.size);
        sizeInput.characters = 5;
        
        if (hasCase) {
            g2.add("statictext", undefined, "  Case:").preferredSize = [45, 20];
            var caseDrop = g2.add("dropdownlist", undefined, ["Default", "UPPERCASE", "lowercase"]);
            caseDrop.preferredSize = [100, 22];
            if (typoSettings.textCase === "UPPERCASE") caseDrop.selection = 1;
            else if (typoSettings.textCase === "lowercase") caseDrop.selection = 2;
            else caseDrop.selection = 0;
        } else {
            var caseDrop = null;
        }
        
        return {font: fontDrop, size: sizeInput, textCase: caseDrop};
    }
    
    // Row 1: Year Title | Day Names
    var typoRow1 = typoTab.add("group");
    typoRow1.orientation = "row";
    typoRow1.alignChildren = ["left", "top"];
    typoRow1.spacing = 20;
    
    var yearTitleTypo = createTypoGroup(typoRow1, "Year Title", settings.typography.yearTitle, true);
    var dayNamesTypo = createTypoGroup(typoRow1, "Day Names", settings.typography.dayNames, true);
    
    // Row 2: Month Titles | Dates
    var typoRow2 = typoTab.add("group");
    typoRow2.orientation = "row";
    typoRow2.alignChildren = ["left", "top"];
    typoRow2.spacing = 20;
    
    var monthTitlesTypo = createTypoGroup(typoRow2, "Month Titles", settings.typography.monthTitles, true);
    var datesTypo = createTypoGroup(typoRow2, "Dates", settings.typography.dates, false);
    
    // Row 3: Holiday List Title | Holiday List Text
    var typoRow3 = typoTab.add("group");
    typoRow3.orientation = "row";
    typoRow3.alignChildren = ["left", "top"];
    typoRow3.spacing = 20;
    
    var holidayListTitleTypo = createTypoGroup(typoRow3, "Holiday List Title", settings.typography.holidayListTitle, true);
    var holidayListTextTypo = createTypoGroup(typoRow3, "Holiday List Text", settings.typography.holidayListText, false);
    
    function updateFontDropdowns() {
        var dropdowns = [yearTitleTypo.font, monthTitlesTypo.font, dayNamesTypo.font, 
                        datesTypo.font, holidayListTitleTypo.font, holidayListTextTypo.font];
        
        for (var i = 0; i < dropdowns.length; i++) {
            var currentSel = dropdowns[i].selection ? dropdowns[i].selection.text : null;
            dropdowns[i].removeAll();
            for (var j = 0; j < fontList.length; j++) {
                dropdowns[i].add("item", fontList[j]);
            }
            if (currentSel) {
                for (var j = 0; j < fontList.length; j++) {
                    if (fontList[j] === currentSel) {
                        dropdowns[i].selection = j;
                        break;
                    }
                }
            }
            if (!dropdowns[i].selection && fontList.length > 0) {
                dropdowns[i].selection = 0;
            }
        }
    }
    
    // ========================================================================
    // TAB 5: COLORS
    // ========================================================================
    
    var colorsTab = tabGroup.add("tab", undefined, "Colors");
    colorsTab.orientation = "column";
    colorsTab.alignChildren = ["fill", "top"];
    colorsTab.spacing = 8;
    colorsTab.margins = 10;
    
    colorsTab.add("statictext", undefined, "Enter colors as Hex codes (e.g., #FF6347) - Click preview box to open color picker");
    
    // Color input with preview box
    function createColorInput(parent, label, defaultValue) {
        var g = parent.add("group");
        g.orientation = "row";
        g.add("statictext", undefined, label + ":").preferredSize = [160, 20];
        var input = g.add("edittext", undefined, defaultValue);
        input.characters = 9;
        
        // Color preview box using a panel
        var previewPanel = g.add("panel", undefined, "");
        previewPanel.preferredSize = [24, 24];
        previewPanel.margins = 0;
        previewPanel.previewColor = [0, 0, 0];
        previewPanel.helpTip = "Click to open color picker";
        
        // Helper to paint the preview background
        function paintPreview(hex) {
            var rgb = hexToRGB(hex);
            if (!rgb || rgb.length !== 3) rgb = [0, 0, 0];
            previewPanel.previewColor = rgb;
            // Use hide/show to force redraw
            try {
                previewPanel.hide();
                previewPanel.show();
            } catch(e) {}
        }
        
        previewPanel.onDraw = function() {
            try {
                var gfx = this.graphics;
                var c = this.previewColor || [0, 0, 0];
                var b = gfx.newBrush(gfx.BrushType.SOLID_COLOR, c);
                var p = gfx.newPath();
                p.rectPath(0, 0, this.size[0], this.size[1]);
                gfx.fillPath(b, p);
                var pen = gfx.newPen(gfx.PenType.SOLID_COLOR, [0, 0, 0], 1);
                gfx.strokePath(pen, p);
            } catch(e) {}
        };
        
        // Store reference for updates
        previewPanel.colorInput = input;
        
        previewPanel.onClick = function() {
            var newColor = showColorPicker(this.colorInput.text);
            if (newColor) {
                this.colorInput.text = newColor;
                paintPreview(newColor);
            }
        };
        
        // Update preview when input text changes manually
        input.onChange = function() {
            paintPreview(this.text);
        };
        
        // Set initial color (onDraw will handle display)
        // Do NOT call paintPreview here - let onDraw handle initial draw
        previewPanel.previewColor = hexToRGB(defaultValue) || [0, 0, 0];
        
        return {input: input, preview: previewPanel};
    }
    
    // 2-column layout for colors
    var colorRow = colorsTab.add("group");
    colorRow.orientation = "row";
    colorRow.alignChildren = ["left", "top"];
    colorRow.spacing = 15;
    
    var colorColLeft = colorRow.add("group");
    colorColLeft.orientation = "column";
    colorColLeft.spacing = 5;
    
    var colorColRight = colorRow.add("group");
    colorColRight.orientation = "column";
    colorColRight.spacing = 5;
    
    var colorInputs = {
        yearTitle: createColorInput(colorColLeft, "Year Title Color", settings.colors.yearTitle),
        monthTitle: createColorInput(colorColLeft, "Month Title Color", settings.colors.monthTitle),
        dayNames: createColorInput(colorColLeft, "Day Names Color", settings.colors.dayNames),
        weekendDayName: createColorInput(colorColLeft, "Weekend Day Name Color", settings.colors.weekendDayName),
        dates: createColorInput(colorColLeft, "Dates Color", settings.colors.dates),
        weekendColor: createColorInput(colorColLeft, "Weekend Color", settings.colors.weekendColor),
        otherMonthDays: createColorInput(colorColRight, "Other Month Days", settings.colors.otherMonthDays),
        holidayDayColor: createColorInput(colorColRight, "Holiday Date Color", settings.colors.holidayDayColor),
        listTitleColor: createColorInput(colorColRight, "List Title Color", settings.colors.listTitleColor),
        listDateColor: createColorInput(colorColRight, "List Date Color", settings.colors.listDateColor),
        listNameColor: createColorInput(colorColRight, "List Name Color", settings.colors.listNameColor)
    };
    
    // ========================================================================
    // BOTTOM BUTTONS
    // ========================================================================
    
    var bottomGroup = dialog.add("group");
    bottomGroup.orientation = "row";
    bottomGroup.alignment = ["fill", "bottom"];
    bottomGroup.spacing = 8;
    
    var saveDefaultBtn = bottomGroup.add("button", undefined, "Save as Default");
    var exportBtn = bottomGroup.add("button", undefined, "Export...");
    var importSettingsBtn = bottomGroup.add("button", undefined, "Import...");
    var resetBtn = bottomGroup.add("button", undefined, "Reset Defaults");
    
    bottomGroup.add("statictext", undefined, "").alignment = "fill";
    
    var generateBtn = bottomGroup.add("button", undefined, "Generate Calendar", {name: "ok"});
    var cancelBtn = bottomGroup.add("button", undefined, "Cancel");
    
    // ========================================================================
    // HELPER FUNCTIONS
    // ========================================================================
    
    function getSettingsFromUI() {
        // Parse holidays from text
        var holidayResult = parseHolidaysFromText(holidayText.text);
        
        return {
            year: parseInt(yearInput.text, 10),
            language: langDropdown.selection ? langDropdown.selection.text : "English",
            rtl: rtlCheckbox.value,
            showPreviousMonth: showPrevMonthCheckbox.value,
            startDay: startDayDropdown.selection.index,
            layoutColumns: parseInt(columnsInput.text, 10),
            layoutRows: parseInt(rowsInput.text, 10),
            hSpacing: parseFloat(hSpacingInput.text),
            vSpacing: parseFloat(vSpacingInput.text),
            showWeeks: showWeeksCheckbox.value,
            weekendSaturday: weekendSatCheck.value,
            weekendSunday: weekendSunCheck.value,
            dateRowSpacing: parseFloat(dateRowSpacingInput.text),
            dateColSpacing: parseFloat(dateColSpacingInput.text),
            monthTitleAlignment: monthAlignDropdown.selection ? monthAlignDropdown.selection.text.toLowerCase() : "center",
            showMonthNumber: showMonthNumCheck.value,
            designOptions: {
                presetName: presetDropdown.selection ? presetDropdown.selection.text : "Custom",
                monthBoxed: monthBoxCheck.value,
                boxedCornerStyle: (boxCornerDropdown.selection && boxCornerDropdown.selection.index === 1) ? "sharp" : "rounded",
                headerStyle: (function(){
                    if (!headerDropdown.selection) return "classic";
                    if (headerDropdown.selection.index === 1) return "underline";
                    if (headerDropdown.selection.index === 2) return "headerBlock";
                    return "classic";
                })(),
                weekSeparator: weekSeparatorCheck.value && showWeeksCheckbox.value,
                weekStyle: (function(){
                    if (!weekStyleDropdown.selection) return "none";
                    if (weekStyleDropdown.selection.index === 1) return "horizontal";
                    if (weekStyleDropdown.selection.index === 2) return "vertical";
                    if (weekStyleDropdown.selection.index === 3) return "fullGrid";
                    return "none";
                })(),
                dateStyle: getSelectedDateStyle()
            },
            
            customMonths: (function() {
                var result = [];
                for (var i = 0; i < monthInputs.length; i++) {
                    result.push(monthInputs[i].text);
                }
                return result;
            })(),
            customDays: (function() {
                var result = [];
                for (var i = 0; i < dayInputs.length; i++) {
                    result.push(dayInputs[i].text);
                }
                return result;
            })(),
            
            holidays: holidayResult.holidays,
            colorHolidayDates: colorHolidayDatesCheck.value,
            showHolidayList: showHolidayListCheck.value,
            holidayListTitle: holidayListTitleInput.text,
            holidayListColumns: parseInt(holidayColsInput.text, 10),
            holidayListColSpacing: parseFloat(holidayColSpacingInput.text),
            holidayListPosition: holidayListPositionDropdown.selection ? holidayListPositionDropdown.selection.text.toLowerCase() : "bottom",
            
            typography: {
                yearTitle: {
                    font: yearTitleTypo.font.selection ? yearTitleTypo.font.selection.text : "MyriadPro-Regular",
                    size: parseFloat(yearTitleTypo.size.text),
                    textCase: yearTitleTypo.textCase.selection ? yearTitleTypo.textCase.selection.text : "Default"
                },
                monthTitles: {
                    font: monthTitlesTypo.font.selection ? monthTitlesTypo.font.selection.text : "MyriadPro-Regular",
                    size: parseFloat(monthTitlesTypo.size.text),
                    textCase: monthTitlesTypo.textCase.selection ? monthTitlesTypo.textCase.selection.text : "Default"
                },
                dayNames: {
                    font: dayNamesTypo.font.selection ? dayNamesTypo.font.selection.text : "MyriadPro-Regular",
                    size: parseFloat(dayNamesTypo.size.text),
                    textCase: dayNamesTypo.textCase.selection ? dayNamesTypo.textCase.selection.text : "Default"
                },
                dates: {
                    font: datesTypo.font.selection ? datesTypo.font.selection.text : "MyriadPro-Regular",
                    size: parseFloat(datesTypo.size.text)
                },
                holidayListTitle: {
                    font: holidayListTitleTypo.font.selection ? holidayListTitleTypo.font.selection.text : "MyriadPro-Regular",
                    size: parseFloat(holidayListTitleTypo.size.text),
                    textCase: holidayListTitleTypo.textCase.selection ? holidayListTitleTypo.textCase.selection.text : "Default"
                },
                holidayListText: {
                    font: holidayListTextTypo.font.selection ? holidayListTextTypo.font.selection.text : "MyriadPro-Regular",
                    size: parseFloat(holidayListTextTypo.size.text)
                }
            },
            
            colors: {
                yearTitle: colorInputs.yearTitle.input.text,
                monthTitle: colorInputs.monthTitle.input.text,
                dayNames: colorInputs.dayNames.input.text,
                weekendDayName: colorInputs.weekendDayName.input.text,
                dates: colorInputs.dates.input.text,
                weekendColor: colorInputs.weekendColor.input.text,
                otherMonthDays: colorInputs.otherMonthDays.input.text,
                holidayDayColor: colorInputs.holidayDayColor.input.text,
                listTitleColor: colorInputs.listTitleColor.input.text,
                listDateColor: colorInputs.listDateColor.input.text,
                listNameColor: colorInputs.listNameColor.input.text
            },
            
        };
    }
    
    // ========================================================================
    // BUTTON HANDLERS
    // ========================================================================
    
    saveDefaultBtn.onClick = function() {
        var currentSettings = getSettingsFromUI();
        if (saveSettingsToFile(currentSettings, getSettingsFilePath())) {
            alert("Settings saved as default successfully!");
        }
    };
    
    exportBtn.onClick = function() {
        var file = File.saveDialog("Export settings as JSON", "*.json");
        if (file) {
            var currentSettings = getSettingsFromUI();
            if (saveSettingsToFile(currentSettings, file.fsName)) {
                alert("Settings exported successfully!");
            }
        }
    };
    
    importSettingsBtn.onClick = function() {
        var file = File.openDialog("Import settings from JSON", "*.json");
        if (file) {
            var loaded = loadSettingsFromFile(file.fsName);
            if (loaded) {
                settings = loaded;
                // Update UI with loaded settings
                yearInput.text = settings.year;
                rtlCheckbox.value = settings.rtl;
                showPrevMonthCheckbox.value = settings.showPreviousMonth;
                showWeeksCheckbox.value = settings.showWeeks || false;
                weekSeparatorCheck.enabled = showWeeksCheckbox.value;
                weekendSatCheck.value = settings.weekendSaturday !== false;
                weekendSunCheck.value = settings.weekendSunday !== false;
                columnsInput.text = settings.layoutColumns;
                rowsInput.text = settings.layoutRows;
                hSpacingInput.text = settings.hSpacing;
                vSpacingInput.text = settings.vSpacing;
                
                for (var i = 0; i < 12 && i < settings.customMonths.length; i++) {
                    monthInputs[i].text = settings.customMonths[i];
                }
                for (var i = 0; i < 7 && i < settings.customDays.length; i++) {
                    dayInputs[i].text = settings.customDays[i];
                }
                
                var holidayStr = "";
                for (var i = 0; i < settings.holidays.length; i++) {
                    holidayStr += settings.holidays[i].date + ": " + settings.holidays[i].name + "\n";
                }
                holidayText.text = holidayStr;
                
                // Update new settings if they exist
                if (settings.colorHolidayDates !== undefined) {
                    colorHolidayDatesCheck.value = settings.colorHolidayDates;
                }
                if (settings.holidayListPosition) {
                    if (settings.holidayListPosition === "left") {
                        holidayListPositionDropdown.selection = 0;
                    } else if (settings.holidayListPosition === "top") {
                        holidayListPositionDropdown.selection = 1;
                    } else {
                        holidayListPositionDropdown.selection = 2;
                    }
                }
                
                // Update layout settings
                if (settings.dateRowSpacing !== undefined) {
                    dateRowSpacingInput.text = settings.dateRowSpacing;
                }
                if (settings.dateColSpacing !== undefined) {
                    dateColSpacingInput.text = settings.dateColSpacing;
                }
                if (settings.monthTitleAlignment) {
                    if (settings.monthTitleAlignment === "left") {
                        monthAlignDropdown.selection = 0;
                    } else if (settings.monthTitleAlignment === "right") {
                        monthAlignDropdown.selection = 2;
                    } else {
                        monthAlignDropdown.selection = 1;
                    }
                }
                if (settings.showMonthNumber !== undefined) {
                    showMonthNumCheck.value = settings.showMonthNumber;
                }
                applyDesignOptionsToControls(settings.designOptions || {});
                
                alert("Settings imported successfully!");
            }
        }
    };
    
    resetBtn.onClick = function() {
        if (confirm("Reset all settings to factory defaults? This cannot be undone.")) {
            settings = getDefaultSettings();
            // Update UI
            yearInput.text = settings.year;
            rtlCheckbox.value = settings.rtl;
            showPrevMonthCheckbox.value = settings.showPreviousMonth;
            showWeeksCheckbox.value = settings.showWeeks;
            weekSeparatorCheck.enabled = showWeeksCheckbox.value;
            weekendSatCheck.value = true;
            weekendSunCheck.value = true;
            columnsInput.text = settings.layoutColumns;
            rowsInput.text = settings.layoutRows;
            hSpacingInput.text = settings.hSpacing;
            vSpacingInput.text = settings.vSpacing;
            
            langDropdown.selection = 0;
            startDayDropdown.selection = 0;
            
            var langData = LANGUAGES["English"];
            for (var i = 0; i < 12; i++) {
                monthInputs[i].text = langData.months[i];
            }
            for (var i = 0; i < 7; i++) {
                dayInputs[i].text = langData.days[i];
            }
            
            holidayText.text = "";
            colorHolidayDatesCheck.value = true;
            showHolidayListCheck.value = false;
            holidayListTitleInput.text = "Holidays";
            holidayColsInput.text = "3";
            holidayColSpacingInput.text = "50";
            holidayListPositionDropdown.selection = 2; // bottom
            
            // Reset layout options
            dateRowSpacingInput.text = "18";
            dateColSpacingInput.text = "28";
            monthAlignDropdown.selection = 1; // center
            showMonthNumCheck.value = false;
            
            applyDesignOptionsToControls(getDefaultSettings().designOptions);
            
            alert("Settings reset to factory defaults!");
        }
    };
    
    generateBtn.onClick = function() {
        try {
            var currentSettings = getSettingsFromUI();
            if (isNaN(currentSettings.year)) {
                alert("Please enter a valid year.");
                return;
            }
            
            removePreviewLayer();
            createYearCalendar(doc, currentSettings, false);
            dialog.close();
        } catch (e) {
            alert("Error generating calendar:\n" + e.toString() + "\nLine: " + e.line);
        }
    };
    
    cancelBtn.onClick = function() {
        removePreviewLayer();
        dialog.close();
    };
    
    dialog.onClose = function() {
        removePreviewLayer();
    };
    
    // Show dialog
    dialog.center();
    dialog.show();
}

// ============================================================================
// CALENDAR GENERATION FUNCTION - All 10 Design Styles
// ============================================================================

function createYearCalendar(doc, settings, isPreview) {
    try {
        var year = settings.year;
        var columns = settings.layoutColumns;
        if (columns < 1) columns = 1;
        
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
        
        var cellWidth = settings.dateColSpacing || 28;
        var rowHeight = settings.dateRowSpacing || 18;
        var designOptions = settings.designOptions || {};
        var headerStyle = designOptions.headerStyle || "classic";
        var weekStyle = designOptions.weekStyle || "none";
        var weekSeparatorEnabled = (designOptions.weekSeparator === true) && settings.showWeeks;
        var monthBoxed = designOptions.monthBoxed === true;
        var boxCornerStyle = designOptions.boxedCornerStyle || "rounded";
        var dateStyle = designOptions.dateStyle || "none";
        var bubbleDates = dateStyle === "bubble";
        var circleOutlineDates = dateStyle === "circle";
        var checkerboardDates = dateStyle === "checkerboard";
        // Get fonts
        var yearTitleFont = getFont(settings.typography.yearTitle.font);
        var monthTitleFont = getFont(settings.typography.monthTitles.font);
        var dayNameFont = getFont(settings.typography.dayNames.font);
        var dateFont = getFont(settings.typography.dates.font);
        
        // Get colors
        var yearTitleColor = hexToColor(settings.colors.yearTitle);
        var monthTitleColor = hexToColor(settings.colors.monthTitle);
        var dayNamesColor = hexToColor(settings.colors.dayNames);
        var weekendDayNameColor = hexToColor(settings.colors.weekendDayName);
        var datesColor = hexToColor(settings.colors.dates);
        var weekendColor = hexToColor(settings.colors.weekendColor);
        var otherMonthColor = hexToColor(settings.colors.otherMonthDays);
        var holidayColor = hexToColor(settings.colors.holidayDayColor);
        var blackColor = getBlackColor();
        var grayColor = getGrayColor(40);
        var lightGrayColor = getGrayColor(10);
        
        // Week column width
        var weekColWidth = settings.showWeeks ? 40 : 0;
        
        // Create layer
        var calendarLayer = doc.layerSets.add();
        calendarLayer.name = isPreview ? PREVIEW_LAYER_NAME : (year + " Calendar");
        var targetLayerSet = null;
        if (doc.activeLayer) {
            if (doc.activeLayer.typename === "LayerSet") {
                targetLayerSet = doc.activeLayer;
            } else if (doc.activeLayer.parent && doc.activeLayer.parent.typename === "LayerSet") {
                targetLayerSet = doc.activeLayer.parent;
            }
        }
        if (targetLayerSet) {
            try {
                calendarLayer.move(targetLayerSet, ElementPlacement.INSIDE);
                calendarLayer.move(targetLayerSet, ElementPlacement.PLACEATEND);
            } catch (ignoreMoveErr) {}
        }
        
        // Calculate month box width
        var monthBoxWidth = (cellWidth * 7) + weekColWidth;
        var totalCalendarWidth = (columns * monthBoxWidth) + ((columns - 1) * settings.hSpacing);
        
        // Main Year Title
        var yearTitleLayer = renderTextElement(doc, calendarLayer, docHeight, {
            contents: applyTextCase(String(year), settings.typography.yearTitle.textCase),
            size: settings.typography.yearTitle.size,
            font: yearTitleFont,
            color: yearTitleColor,
            name: "Year Title",
            center: startX + (totalCalendarWidth / 2),
            top: startY
        });
        
        startY -= (settings.typography.yearTitle.size + 40);
        
        // Generate 12 months
        // Calculate dynamic vertical spacing based on typography + row height
        var maxDateRows = 6; // worst case weeks per month
        var headerHeight = settings.typography.monthTitles.size + 10 + settings.typography.dayNames.size + 10;
        var dateAreaHeight = (rowHeight * maxDateRows) + settings.typography.dates.size;
        var styleExtraHeight = monthBoxed ? 30 : 0; // extra padding for boxed month
        var monthVerticalStep = headerHeight + dateAreaHeight + styleExtraHeight + settings.vSpacing;
        
        for (var month = 0; month < 12; month++) {
            var col = month % columns;
            var row = Math.floor(month / columns);
            
            var monthOriginX = startX + col * (monthBoxWidth + settings.hSpacing);
            var monthOriginY = startY - row * monthVerticalStep;
            
            // Month Title
            var monthTitleText = settings.customMonths[month];
            var monthNumberText = (month + 1 < 10 ? "0" : "") + (month + 1);
            var showMonthNumber = settings.showMonthNumber === true;
            if (showMonthNumber) {
                monthTitleText = monthNumberText + " " + monthTitleText;
            }
            var alignment = settings.monthTitleAlignment || "center";
            var positionOptions = {
                contents: applyTextCase(monthTitleText, settings.typography.monthTitles.textCase),
                size: settings.typography.monthTitles.size,
                font: monthTitleFont,
                color: monthTitleColor,
                name: "Month Title " + (month + 1),
                top: monthOriginY
            };
            if (alignment === "left") {
                positionOptions.left = monthOriginX;
            } else if (alignment === "right") {
                positionOptions.right = monthOriginX + monthBoxWidth;
            } else {
                positionOptions.center = monthOriginX + (monthBoxWidth / 2);
            }
            var monthTitleLayer = renderTextElement(doc, calendarLayer, docHeight, positionOptions);
            
            var dayHeaderY = monthOriginY - settings.typography.monthTitles.size - 10;
            
            // Month boxed background
            if (monthBoxed) {
                var boxPadding = 15;
                var boxTop = monthOriginY + boxPadding;
                var fixedHeight = boxPadding + settings.typography.monthTitles.size + 10 + 
                                 settings.typography.dayNames.size + 10 + (6 * rowHeight) + boxPadding;
                var fixedWidth = monthBoxWidth + (boxPadding * 2);
                if (boxCornerStyle === "sharp") {
                    drawRect(calendarLayer, monthOriginX - boxPadding, boxTop, fixedWidth, fixedHeight, false, true, blackColor);
                } else {
                drawRoundedRect(calendarLayer, monthOriginX - boxPadding, boxTop, fixedWidth, fixedHeight, 10, false, true, blackColor);
                }
            }
            
            // Week header if enabled
            if (settings.showWeeks) {
                var weekCenter = monthOriginX + (weekColWidth / 2);
                renderTextElement(doc, calendarLayer, docHeight, {
                    contents: applyTextCase("Wk", settings.typography.dayNames.textCase),
                    size: settings.typography.dayNames.size,
                    font: dayNameFont,
                    color: dayNamesColor,
                    name: "Week Header " + (month + 1),
                    center: weekCenter,
                    top: dayHeaderY
                });
            }
            
            // Day Headers
            var dayNames = settings.customDays.slice();
            // Rotate based on start day
            var rotatedDays = dayNames.slice(settings.startDay).concat(dayNames.slice(0, settings.startDay));
            
            for (var i = 0; i < 7; i++) {
                var dayOfWeek = (i + settings.startDay) % 7;
                var isWeekendDay = false;
                if (settings.weekendSunday && dayOfWeek === 0) isWeekendDay = true;
                if (settings.weekendSaturday && dayOfWeek === 6) isWeekendDay = true;
                var dayHeaderColor = isWeekendDay ? weekendDayNameColor : dayNamesColor;
                var cellCenterX = monthOriginX + weekColWidth + (i * cellWidth) + (cellWidth / 2);
                renderTextElement(doc, calendarLayer, docHeight, {
                    contents: applyTextCase(rotatedDays[i], settings.typography.dayNames.textCase),
                    size: settings.typography.dayNames.size,
                    font: dayNameFont,
                    color: dayHeaderColor,
                    name: "Day Header " + rotatedDays[i] + " " + (month + 1),
                    center: cellCenterX,
                    top: dayHeaderY
                });
            }
            
            // Header underline
            if (headerStyle === "underline") {
                var lineY = dayHeaderY - settings.typography.dayNames.size - 2;
                var lineStart = monthOriginX + weekColWidth;
                var lineEnd = lineStart + (cellWidth * 7);
                drawLine(calendarLayer, lineStart, lineY, lineEnd, lineY, 0.5, dayNamesColor);
            }
            
            // Header block fill
            if (headerStyle === "headerBlock") {
                var headerBgWidth = monthBoxWidth;
                var hBlockTop = dayHeaderY + (settings.typography.dayNames.size / 2) + 4;
                drawRect(calendarLayer, monthOriginX, hBlockTop, headerBgWidth, 
                        settings.typography.dayNames.size + 12, true, false, lightGrayColor);
            }
            
            var dateY = dayHeaderY - settings.typography.dayNames.size - 10;
            
            // Get month info
            var firstDayObj = new Date(year, month, 1);
            var daysInMonth = new Date(year, month + 1, 0).getDate();
            var actualDayOfWeek = firstDayObj.getDay();
            var visualStartColumn = (actualDayOfWeek - settings.startDay + 7) % 7;
            
            var lastDrawnRow = -1;
            var maxRowIndex = 0;
            
            // Previous month days
            if (settings.showPreviousMonth && visualStartColumn > 0) {
                var prevDays = getPreviousMonthDays(year, month, settings.startDay);
                for (var i = 0; i < prevDays.length; i++) {
                    var dateCol = i;
                    var currentY = dateY;
                    var cellCenterX = monthOriginX + weekColWidth + (dateCol * cellWidth) + (cellWidth / 2);
                    
                    renderTextElement(doc, calendarLayer, docHeight, {
                        contents: String(prevDays[i].day),
                        size: settings.typography.dates.size,
                        font: dateFont,
                        color: otherMonthColor,
                        name: "Prev Date " + prevDays[i].day + " (" + (month + 1) + ")",
                        center: cellCenterX,
                        top: currentY
                    });
                }
            }
            
            // Current month days
            for (var day = 1; day <= daysInMonth; day++) {
                var currentDate = new Date(year, month, day);
                var absoluteIndex = (day - 1) + visualStartColumn;
                var dateRow = Math.floor(absoluteIndex / 7);
                var dateCol = absoluteIndex % 7;
                maxRowIndex = Math.max(maxRowIndex, dateRow);
                
                var currentY = dateY - (dateRow * rowHeight);
                var cellCenterX = monthOriginX + weekColWidth + (dateCol * cellWidth) + (cellWidth / 2);
                
                // Week Numbers
                if (settings.showWeeks && dateRow !== lastDrawnRow) {
                    var calcDate = new Date(currentDate);
                    if (settings.startDay === 0) calcDate.setDate(calcDate.getDate() + 1);
                    var weekNumber = getWeekNumber(calcDate);
                    
                    var wCenter = monthOriginX + (weekColWidth / 2);
                    renderTextElement(doc, calendarLayer, docHeight, {
                        contents: String(weekNumber),
                        size: settings.typography.dates.size,
                        font: dateFont,
                        color: datesColor,
                        name: "Week #" + weekNumber + " (" + (month + 1) + ")",
                        center: wCenter,
                        top: currentY
                    });
                    
                    lastDrawnRow = dateRow;
                }
                
                // Check for holidays
                var holidays = getHolidaysForDate(year, month, day, settings.holidays);
                var hasHoliday = holidays.length > 0;
                
                // Check for weekend
                var dayOfWeek = (dateCol + settings.startDay) % 7;
                var isWeekendDay = false;
                if (settings.weekendSunday && dayOfWeek === 0) isWeekendDay = true;
                if (settings.weekendSaturday && dayOfWeek === 6) isWeekendDay = true;
                
                // Determine color
                var colorHolidays = settings.colorHolidayDates !== false;
                var dateColor = datesColor;
                if (hasHoliday && colorHolidays) {
                    dateColor = holidayColor;
                } else if (isWeekendDay) {
                    dateColor = weekendColor;
                }
                
                renderTextElement(doc, calendarLayer, docHeight, {
                    contents: String(day),
                    size: settings.typography.dates.size,
                    font: dateFont,
                    color: dateColor,
                    name: "Date " + (month + 1) + "-" + day,
                    center: cellCenterX,
                    top: currentY
                });
                
                // Bubble Dates (filled circles behind text)
                if (bubbleDates) {
                    drawEllipse(calendarLayer, cellCenterX, currentY - (settings.typography.dates.size / 3), 
                               (settings.typography.dates.size * 0.9), true, false, lightGrayColor);
                }
                
                // Circle Outlines (stroke only)
                if (circleOutlineDates) {
                    drawEllipse(calendarLayer, cellCenterX, currentY - (settings.typography.dates.size / 3), 
                               (settings.typography.dates.size * 0.9), false, true, grayColor);
                }
                
                // Checkerboard (alternating filled boxes)
                if (checkerboardDates) {
                    if ((dateRow + dateCol) % 2 === 0) {
                        var boxW = cellWidth;
                        var boxH = rowHeight;
                        var gridLeft = monthOriginX + weekColWidth + (dateCol * cellWidth);
                        var boxTop = currentY + (rowHeight - settings.typography.dates.size) / 2;
                        drawRect(calendarLayer, gridLeft, boxTop, boxW, boxH, true, false, lightGrayColor);
                    }
                }
            }
            
            // Next month days
            if (settings.showPreviousMonth) {
                var nextDays = getNextMonthDays(year, month, daysInMonth, settings.startDay);
                var startIndex = visualStartColumn + daysInMonth;
                
                for (var i = 0; i < nextDays.length; i++) {
                    var absoluteIndex = startIndex + i;
                    var dateRow = Math.floor(absoluteIndex / 7);
                    var dateCol = absoluteIndex % 7;
                    
                    var currentY = dateY - (dateRow * rowHeight);
                    var cellCenterX = monthOriginX + weekColWidth + (dateCol * cellWidth) + (cellWidth / 2);
                    
                    renderTextElement(doc, calendarLayer, docHeight, {
                        contents: String(nextDays[i].day),
                        size: settings.typography.dates.size,
                        font: dateFont,
                        color: otherMonthColor,
                        name: "Next Date " + nextDays[i].day + " (" + (month + 1) + ")",
                        center: cellCenterX,
                        top: currentY
                    });
                }
            }
            
            // Post-loop styles
            var drawHorizontalLines = (weekStyle === "horizontal" || weekStyle === "fullGrid");
            var drawVerticalLines = (weekStyle === "vertical" || weekStyle === "fullGrid");
            var rowsToDraw = (drawHorizontalLines || drawVerticalLines) ? 5 : maxRowIndex;
            var gridTopY = dateY + (rowHeight / 2);
            var gridBottomY = gridTopY - ((rowsToDraw + 1) * rowHeight);
            
            // Week Separator line between week numbers and grid
            if (weekSeparatorEnabled) {
                var sepX = monthOriginX + weekColWidth;
                drawLine(calendarLayer, sepX, dayHeaderY + 10, sepX, gridBottomY, 0.5, blackColor);
            }
            
                var tableLeft = monthOriginX + weekColWidth;
                var tableRight = monthOriginX + monthBoxWidth;
                var startGridY = dateY + (rowHeight - settings.typography.dates.size) / 2;
                
            if (drawHorizontalLines) {
                var horizontalColor = (weekStyle === "fullGrid") ? blackColor : grayColor;
                for (var r = 0; r <= rowsToDraw + 1; r++) {
                    var ly = startGridY - (r * rowHeight);
                    drawLine(calendarLayer, tableLeft, ly, tableRight, ly, 0.25, horizontalColor);
                }
            }
            
            if (drawVerticalLines) {
                var verticalColor = blackColor;
                var tableTop = startGridY;
                var tableBot = startGridY - ((rowsToDraw + 1) * rowHeight);
                
                drawLine(calendarLayer, tableLeft, tableTop, tableLeft, tableBot, 0.25, verticalColor);
                
                if (settings.showWeeks) {
                    var wx = monthOriginX + weekColWidth;
                    drawLine(calendarLayer, wx, tableTop, wx, tableBot, 0.25, verticalColor);
                }
                
                for (var c = 1; c <= 7; c++) {
                    var lx = tableLeft + (c * cellWidth);
                    drawLine(calendarLayer, lx, tableTop, lx, tableBot, 0.25, verticalColor);
                }
            }
        }
        
        // Render holiday list if enabled
        if (settings.showHolidayList && settings.holidays.length > 0) {
            var position = settings.holidayListPosition || "bottom";
            var calendarRows = Math.ceil(12 / columns);
            var calendarHeight = calendarRows * (180 + settings.vSpacing);
            var calendarWidth = totalCalendarWidth;
            
            if (position === "bottom") {
                renderHolidayList(calendarLayer, doc, docHeight, settings, startX, startY - calendarHeight - 30, "horizontal");
            } else if (position === "top") {
                // Render above the year title
                var topY = docTop - 20;
                renderHolidayList(calendarLayer, doc, docHeight, settings, startX, topY, "horizontal");
            } else if (position === "left") {
                // Render to the left of the calendar
                var leftX = docLeft + 20;
                var listY = startY;
                renderHolidayList(calendarLayer, doc, docHeight, settings, leftX, listY, "vertical");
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

// ============================================================================
// HOLIDAY LIST RENDERING
// ============================================================================

function renderHolidayList(parentLayer, doc, docHeight, settings, startX, startY, layout) {
    var listY = startY;
    var listX = startX;
    
    // Title
    var titleFont = getFont(settings.typography.holidayListTitle.font);
    var titleColor = hexToColor(settings.colors.listTitleColor);
    
    renderTextElement(doc, parentLayer, docHeight, {
        contents: applyTextCase(settings.holidayListTitle, settings.typography.holidayListTitle.textCase),
        size: settings.typography.holidayListTitle.size,
        font: titleFont,
        color: titleColor,
        name: "Holiday Title",
        left: listX,
        top: listY
    });
    
    listY -= (settings.typography.holidayListTitle.size + 10);
    
    // Holiday items
    var textFont = getFont(settings.typography.holidayListText.font);
    var dateColor = hexToColor(settings.colors.listDateColor);
    var nameColor = hexToColor(settings.colors.listNameColor);
    
    var columns = settings.holidayListColumns;
    var colSpacing = settings.holidayListColSpacing;
    var lineHeight = settings.typography.holidayListText.size + 4;
    
    if (layout === "vertical") {
        // Single column vertical layout for left position
        for (var i = 0; i < settings.holidays.length; i++) {
            var y = listY - (i * lineHeight);
            var holiday = settings.holidays[i];
            renderTextElement(doc, parentLayer, docHeight, {
                contents: holiday.date + ": " + holiday.name,
                size: settings.typography.holidayListText.size,
                font: textFont,
                color: nameColor,
                name: "Holiday " + holiday.date,
                left: listX,
                top: y
            });
        }
    } else {
        // Multi-column horizontal layout for top/bottom position
    var itemsPerColumn = Math.ceil(settings.holidays.length / columns);
    
    for (var i = 0; i < settings.holidays.length; i++) {
        var col = Math.floor(i / itemsPerColumn);
        var row = i % itemsPerColumn;
        
            var x = listX + (col * colSpacing);
            var y = listY - (row * lineHeight);
        
        var holiday = settings.holidays[i];
        renderTextElement(doc, parentLayer, docHeight, {
            contents: holiday.date + ": " + holiday.name,
            size: settings.typography.holidayListText.size,
            font: textFont,
            color: nameColor,
            name: "Holiday " + holiday.date,
            left: x,
            top: y
        });
        }
    }
}

// ============================================================================
// MAIN ENTRY POINT
// ============================================================================

function main() {
    if (app.documents.length === 0) {
        alert("Error: Please open a document before running this script.");
        return;
    }
    showSettingsDialog();
}

// Run the script
main();

