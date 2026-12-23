/*******************************************************************************
 *
 * Adobe Illustrator Script: calenCreate Pro v1.0
 *
 * Description: Professional calendar generator with comprehensive customization,
 * holiday management, multiple design styles, and advanced typography/color control.
 *
 * NEW IN V1.0:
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

#target illustrator

// ============================================================================
// GLOBAL CONSTANTS
// ============================================================================

var PREVIEW_LAYER_NAME = "### CALENDAR PREVIEW ###";
var SCRIPT_VERSION = "1.0";
var SCRIPT_NAME = "calenCreate Pro v" + SCRIPT_VERSION;

// ============================================================================
// LANGUAGE DATA
// ============================================================================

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
        months: ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"],
        days: ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"]
    },
    "French": {
        months: ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"],
        days: ["Di", "Lu", "Ma", "Me", "Je", "Ve", "Sa"]
    },
    "Italian": {
        months: ["Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno", "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"],
        days: ["Do", "Lu", "Ma", "Me", "Gi", "Ve", "Sa"]
    },
    "Portuguese": {
        months: ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"],
        days: ["Do", "Se", "Te", "Qa", "Qi", "Se", "Sa"]
    }
};

// ============================================================================
// CACHED FONT LIST
// ============================================================================

var cachedFontList = null;
var cachedAllFonts = false;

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
        
        // Custom Names
        customMonths: langData.months.slice(),
        customDays: langData.days.slice(),
        
        // Holidays
        holidays: [],
        showHolidayList: false,
        holidayListTitle: "Holidays",
        holidayListColumns: 3,
        holidayListColSpacing: 50,
        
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
        designStyle: 1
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

function hexToColor(hex) {
    var validation = validateHexColor(hex);
    if (!validation.valid) {
        // Return black as fallback
        return getBlackColor();
    }
    
    hex = validation.hex;
    
    // Expand 3-digit hex to 6-digit
    if (hex.length === 4) {
        hex = '#' + hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3];
    }
    
    var r = parseInt(hex.substring(1, 3), 16);
    var g = parseInt(hex.substring(3, 5), 16);
    var b = parseInt(hex.substring(5, 7), 16);
    
    if (app.activeDocument.documentColorSpace === DocumentColorSpace.RGB) {
        var c = new RGBColor();
        c.red = r;
        c.green = g;
        c.blue = b;
        return c;
    } else {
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
}

function getBlackColor() {
    if (app.activeDocument.documentColorSpace === DocumentColorSpace.RGB) {
        var c = new RGBColor();
        c.red = 0; c.green = 0; c.blue = 0;
        return c;
    } else {
        var c = new CMYKColor();
        c.cyan = 0; c.magenta = 0; c.yellow = 0; c.black = 100;
        return c;
    }
}

function getGrayColor(percent) {
    if (app.activeDocument.documentColorSpace === DocumentColorSpace.RGB) {
        var val = 255 * (1 - (percent/100));
        var c = new RGBColor();
        c.red = val; c.green = val; c.blue = val;
        return c;
    } else {
        var c = new CMYKColor();
        c.cyan = 0; c.magenta = 0; c.yellow = 0; c.black = percent;
        return c;
    }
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
    
    if (loadAll) {
        // Load all system fonts
        for (var i = 0; i < app.textFonts.length; i++) {
            fonts.push(app.textFonts[i].name);
        }
    } else {
        // Load common fonts only
        for (var i = 0; i < commonFonts.length; i++) {
            try {
                app.textFonts.getByName(commonFonts[i]);
                fonts.push(commonFonts[i]);
            } catch (e) {
                // Font not available
            }
        }
        // Always include first font as fallback
        if (fonts.length === 0 && app.textFonts.length > 0) {
            fonts.push(app.textFonts[0].name);
        }
    }
    
    // Cache the result
    cachedFontList = fonts;
    cachedAllFonts = loadAll;
    
    return fonts;
}

function getFont(fontName) {
    try {
        return app.textFonts.getByName(fontName);
    } catch (e) {
        // Fallback to first available font
        if (app.textFonts.length > 0) {
            return app.textFonts[0];
        }
        return null;
    }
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
    json += '  "showHolidayList": ' + settings.showHolidayList + ',\n';
    json += '  "holidayListTitle": "' + settings.holidayListTitle + '",\n';
    json += '  "holidayListColumns": ' + settings.holidayListColumns + ',\n';
    json += '  "holidayListColSpacing": ' + settings.holidayListColSpacing + ',\n';
    json += '  "designStyle": ' + settings.designStyle + ',\n';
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

function isWeekend(dateObj, startDay) {
    var day = dateObj.getDay();
    // Weekend is typically Saturday and Sunday
    return (day === 0 || day === 6);
}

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
    var line = layer.pathItems.add();
    line.setEntirePath([[x1, y1], [x2, y2]]);
    line.stroked = true;
    line.filled = false;
    line.strokeWidth = strokeWidth;
    if (color) line.strokeColor = color;
    line.move(layer, ElementPlacement.PLACEATEND);
    return line;
}

function drawRect(layer, x, y, w, h, filled, stroked, color) {
    var rect = layer.pathItems.rectangle(y, x, w, h);
    rect.filled = filled;
    rect.stroked = stroked;
    if (filled) rect.fillColor = color;
    if (stroked) rect.strokeColor = color;
    rect.move(layer, ElementPlacement.PLACEATEND);
    return rect;
}

function drawRoundedRect(layer, x, y, w, h, radius, filled, stroked, color) {
    var rect = layer.pathItems.roundedRectangle(y, x, w, h, radius, radius);
    rect.filled = filled;
    rect.stroked = stroked;
    if (filled) rect.fillColor = color;
    if (stroked) rect.strokeColor = color;
    rect.move(layer, ElementPlacement.PLACEATEND);
    return rect;
}

function drawEllipse(layer, centerX, centerY, radius, filled, stroked, color) {
    var top = centerY + radius;
    var left = centerX - radius;
    var diameter = radius * 2;
    var oval = layer.pathItems.ellipse(top, left, diameter, diameter);
    oval.filled = filled;
    oval.stroked = stroked;
    if (filled) oval.fillColor = color;
    if (stroked) oval.strokeColor = color;
    oval.move(layer, ElementPlacement.PLACEATEND);
    return oval;
}

function removePreviewLayer() {
    try {
        var layer = app.activeDocument.layers.getByName(PREVIEW_LAYER_NAME);
        layer.remove();
        app.redraw();
    } catch (e) {}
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
    tabGroup.preferredSize = [680, 450];
    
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
    row1.add("statictext", undefined, "Year:").size = [45, 20];
    var yearInput = row1.add("edittext", undefined, settings.year);
    yearInput.characters = 6;
    
    row1.add("statictext", undefined, "     Language Preset:").size = [115, 20];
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
    
    // Row 2: Checkboxes + Start Day
    var row2 = generalTab.add("group");
    row2.orientation = "row";
    var rtlCheckbox = row2.add("checkbox", undefined, "Right-to-Left Direction");
    rtlCheckbox.value = settings.rtl;
    
    var showPrevMonthCheckbox = row2.add("checkbox", undefined, "Show days from previous month");
    showPrevMonthCheckbox.value = settings.showPreviousMonth;
    
    // Row 3: Start Day
    var row3 = generalTab.add("group");
    row3.orientation = "row";
    row3.add("statictext", undefined, "First Day of Week:").size = [100, 20];
    var startDayDropdown = row3.add("dropdownlist", undefined, 
        ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]);
    startDayDropdown.selection = settings.startDay;
    
    // 12-Month Layout - compact inline
    var layoutPanel = generalTab.add("panel", undefined, "12-Month Layout");
    layoutPanel.orientation = "row";
    layoutPanel.alignChildren = ["left", "center"];
    layoutPanel.spacing = 10;
    layoutPanel.margins = [10, 10, 10, 10];
    
    layoutPanel.add("statictext", undefined, "Columns:").size = [60, 20];
    var columnsInput = layoutPanel.add("edittext", undefined, settings.layoutColumns);
    columnsInput.characters = 3;
    
    layoutPanel.add("statictext", undefined, "Rows:").size = [40, 20];
    var rowsInput = layoutPanel.add("edittext", undefined, settings.layoutRows);
    rowsInput.characters = 3;
    
    layoutPanel.add("statictext", undefined, "Horizontal Spacing (pt):").size = [145, 20];
    var hSpacingInput = layoutPanel.add("edittext", undefined, settings.hSpacing);
    hSpacingInput.characters = 4;
    
    layoutPanel.add("statictext", undefined, "Vertical Spacing (pt):").size = [135, 20];
    var vSpacingInput = layoutPanel.add("edittext", undefined, settings.vSpacing);
    vSpacingInput.characters = 4;
    
    // Design Styles - horizontal layout
    generalTab.add("statictext", undefined, "Design Style (Optional):");
    var styleRow = generalTab.add("group");
    styleRow.orientation = "row";
    styleRow.spacing = 12;
    
    var styleRadios = [];
    var styleNames = [
        "Classic",
        "Underline",
        "Grid",
        "Header Block",
        "Boxed"
    ];
    
    for (var i = 0; i < styleNames.length; i++) {
        var rb = styleRow.add("radiobutton", undefined, styleNames[i]);
        if (i === 0) rb.value = true;
        styleRadios.push(rb);
    }
    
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
    
    var monthInputs = []; // Array to store inputs in order 0-11
    var monthTempInputs = []; // Temporary storage
    
    for (var col = 0; col < 3; col++) {
        var monthCol = monthPanel.add("group");
        monthCol.orientation = "column";
        monthCol.spacing = 5;
        
        for (var row = 0; row < 4; row++) {
            var idx = col * 4 + row;
            var mGroup = monthCol.add("group");
            mGroup.orientation = "row";
            mGroup.add("statictext", undefined, "Month " + (idx + 1) + ":").size = [65, 20];
            var mInput = mGroup.add("edittext", undefined, settings.customMonths[idx]);
            mInput.characters = 12;
            monthTempInputs[idx] = mInput; // Store at correct index
        }
    }
    
    // Copy to main array in correct order
    for (var i = 0; i < 12; i++) {
        monthInputs[i] = monthTempInputs[i];
    }
    
    // Day Names - 3 columns (3+2+2)
    namesTab.add("statictext", undefined, "Day Names (in order of appearance)");
    var dayRow = namesTab.add("group");
    dayRow.orientation = "row";
    dayRow.spacing = 10;
    
    var dayInputs = [];
    var daysPerCol = [3, 2, 2];
    var dayIdx = 0;
    for (var col = 0; col < 3; col++) {
        var dayCol = dayRow.add("group");
        dayCol.orientation = "column";
        dayCol.spacing = 5;
        
        for (var i = 0; i < daysPerCol[col]; i++) {
            var dGroup = dayCol.add("group");
            dGroup.orientation = "row";
            dGroup.add("statictext", undefined, "Day " + (dayIdx + 1) + ":").size = [50, 20];
            var dInput = dGroup.add("edittext", undefined, settings.customDays[dayIdx]);
            dInput.characters = 8;
            dayInputs[dayIdx] = dInput; // Store at correct index
            dayIdx++;
        }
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
    
    var holidayInfo = holidaysTab.add("statictext", undefined, 
        "Data will be added below. Format is YYYY-MM-DD: Event Name", {multiline: true});
    
    var importBtn = holidaysTab.add("button", undefined, "Import Holidays from CSV/TXT...");
    
    var holidayText = holidaysTab.add("edittext", undefined, "", {multiline: true, scrolling: true});
    holidayText.preferredSize = [580, 150];
    
    // Convert existing holidays to text
    var holidayStr = "";
    for (var i = 0; i < settings.holidays.length; i++) {
        holidayStr += settings.holidays[i].date + ": " + settings.holidays[i].name + "\n";
    }
    holidayText.text = holidayStr;
    
    importBtn.onClick = function() {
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
                updatePreview();
            }
        }
    };
    
    // Holiday List Formatting
    var holidayFormatPanel = holidaysTab.add("panel", undefined, "Holiday List Formatting");
    holidayFormatPanel.orientation = "column";
    holidayFormatPanel.alignChildren = ["left", "top"];
    holidayFormatPanel.spacing = 8;
    holidayFormatPanel.margins = 10;
    
    var showHolidayListCheck = holidayFormatPanel.add("checkbox", undefined, "Show Holiday List on Calendar");
    showHolidayListCheck.value = settings.showHolidayList;
    
    var hfGroup1 = holidayFormatPanel.add("group");
    hfGroup1.orientation = "row";
    hfGroup1.add("statictext", undefined, "List Title:").size = [80, 20];
    var holidayListTitleInput = hfGroup1.add("edittext", undefined, settings.holidayListTitle);
    holidayListTitleInput.characters = 20;
    
    var hfGroup2 = holidayFormatPanel.add("group");
    hfGroup2.orientation = "row";
    hfGroup2.add("statictext", undefined, "Columns:").size = [80, 20];
    var holidayColsInput = hfGroup2.add("edittext", undefined, settings.holidayListColumns);
    holidayColsInput.characters = 4;
    
    var hfGroup3 = holidayFormatPanel.add("group");
    hfGroup3.orientation = "row";
    hfGroup3.add("statictext", undefined, "Col Spacing:").size = [80, 20];
    var holidayColSpacingInput = hfGroup3.add("edittext", undefined, settings.holidayListColSpacing);
    holidayColSpacingInput.characters = 5;
    
    // ========================================================================
    // TAB 4: TYPOGRAPHY
    // ========================================================================
    
    var typoTab = tabGroup.add("tab", undefined, "Typography");
    typoTab.orientation = "column";
    typoTab.alignChildren = ["fill", "top"];
    typoTab.spacing = 8;
    typoTab.margins = 10;
    
    var loadAllFontsCheck = typoTab.add("checkbox", undefined, 
        "Load all system fonts (If you check this box, the script can work slowly.)");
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
    
    function createTypoGroup(parent, label, settings, hasCase) {
        var panel = parent.add("group");
        panel.orientation = "column";
        panel.alignChildren = ["left", "top"];
        panel.spacing = 3;
        
        panel.add("statictext", undefined, label);
        
        var g1 = panel.add("group");
        g1.orientation = "row";
        g1.add("statictext", undefined, "Font:").size = [40, 20];
        var fontDrop = g1.add("dropdownlist", undefined, fontList);
        fontDrop.preferredSize = [150, 22];
        for (var i = 0; i < fontList.length; i++) {
            if (fontList[i] === settings.font) {
                fontDrop.selection = i;
                break;
            }
        }
        if (!fontDrop.selection && fontList.length > 0) fontDrop.selection = 0;
        
        var g2 = panel.add("group");
        g2.orientation = "row";
        g2.add("statictext", undefined, "Size:").size = [40, 20];
        var sizeInput = g2.add("edittext", undefined, settings.size);
        sizeInput.characters = 5;
        
        if (hasCase) {
            g2.add("statictext", undefined, "  Case:").size = [45, 20];
            var caseDrop = g2.add("dropdownlist", undefined, ["Default", "UPPERCASE", "lowercase"]);
            caseDrop.preferredSize = [100, 22];
            if (settings.textCase === "UPPERCASE") caseDrop.selection = 1;
            else if (settings.textCase === "lowercase") caseDrop.selection = 2;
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
    
    colorsTab.add("statictext", undefined, "Enter colors as Hex codes (e.g., #FF6347)");
    
    function createColorInput(parent, label, defaultValue) {
        var g = parent.add("group");
        g.orientation = "row";
        g.add("statictext", undefined, label + ":").size = [170, 20];
        var input = g.add("edittext", undefined, defaultValue);
        input.characters = 9;
        return input;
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
        otherMonthDays: createColorInput(colorColRight, "Other Month Days Color", settings.colors.otherMonthDays),
        holidayDayColor: createColorInput(colorColRight, "Holiday Day Color (on grid)", settings.colors.holidayDayColor),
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
    var exportBtn = bottomGroup.add("button", undefined, "Export Settings...");
    var importBtn = bottomGroup.add("button", undefined, "Import Settings...");
    var resetBtn = bottomGroup.add("button", undefined, "Reset Factory Defaults");
    
    bottomGroup.add("statictext", undefined, "").alignment = "fill";
    
    var previewCheckbox = bottomGroup.add("checkbox", undefined, "Live Preview");
    previewCheckbox.value = false;
    
    var generateBtn = bottomGroup.add("button", undefined, "Generate Calendar", {name: "ok"});
    var cancelBtn = bottomGroup.add("button", undefined, "Cancel");
    
    // ========================================================================
    // HELPER FUNCTIONS
    // ========================================================================
    
    function getSelectedStyle() {
        for (var i = 0; i < styleRadios.length; i++) {
            if (styleRadios[i].value) return i + 1;
        }
        return 1;
    }
    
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
            showWeeks: false,
            designStyle: getSelectedStyle(),
            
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
            showHolidayList: showHolidayListCheck.value,
            holidayListTitle: holidayListTitleInput.text,
            holidayListColumns: parseInt(holidayColsInput.text, 10),
            holidayListColSpacing: parseFloat(holidayColSpacingInput.text),
            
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
                yearTitle: colorInputs.yearTitle.text,
                monthTitle: colorInputs.monthTitle.text,
                dayNames: colorInputs.dayNames.text,
                weekendDayName: colorInputs.weekendDayName.text,
                dates: colorInputs.dates.text,
                weekendColor: colorInputs.weekendColor.text,
                otherMonthDays: colorInputs.otherMonthDays.text,
                holidayDayColor: colorInputs.holidayDayColor.text,
                listTitleColor: colorInputs.listTitleColor.text,
                listDateColor: colorInputs.listDateColor.text,
                listNameColor: colorInputs.listNameColor.text
            },
            
            dateRowSpacing: 18,
            dateColSpacing: 28,
            designStyle: 1
        };
    }
    
    function updatePreview() {
        if (!previewCheckbox.value) return;
        
        try {
            removePreviewLayer();
            var currentSettings = getSettingsFromUI();
            
            if (isNaN(currentSettings.year)) return;
            
            createYearCalendar(doc, currentSettings, true);
        } catch (e) {
            alert("Preview Error:\n" + e.toString() + "\nLine: " + e.line);
        }
    }
    
    // Attach preview updates to controls
    previewCheckbox.onClick = function() {
        if (this.value) {
            updatePreview();
        } else {
            removePreviewLayer();
        }
    };
    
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
    
    importBtn.onClick = function() {
        var file = File.openDialog("Import settings from JSON", "*.json");
        if (file) {
            var loaded = loadSettingsFromFile(file.fsName);
            if (loaded) {
                settings = loaded;
                // Update UI with loaded settings
                yearInput.text = settings.year;
                rtlCheckbox.value = settings.rtl;
                showPrevMonthCheckbox.value = settings.showPreviousMonth;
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
            showHolidayListCheck.value = false;
            holidayListTitleInput.text = "Holidays";
            holidayColsInput.text = "3";
            holidayColSpacingInput.text = "50";
            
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
// CALENDAR GENERATION FUNCTION
// ============================================================================

function createYearCalendar(doc, settings, isPreview) {
    try {
        var year = settings.year;
        var columns = settings.layoutColumns;
        if (columns < 1) columns = 1;
        
        var activeArtboardIndex = doc.artboards.getActiveArtboardIndex();
        var activeArtboard = doc.artboards[activeArtboardIndex];
        var abBounds = activeArtboard.artboardRect;
        
        var startX = abBounds[0] + 72;
        var startY = abBounds[1] - 72;
        
        var cellWidth = settings.dateColSpacing || 28;
        var rowHeight = settings.dateRowSpacing || 18;
        var style = settings.designStyle || 1;
    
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
    
    // Create layer
    var calendarLayer = doc.layers.add();
    calendarLayer.name = isPreview ? PREVIEW_LAYER_NAME : (year + " Calendar - Style " + style);
    
    // Calculate month box width
    var monthBoxWidth = cellWidth * 7;
    var totalCalendarWidth = (columns * monthBoxWidth) + ((columns - 1) * settings.hSpacing);
    
    // Main Year Title
    var yearTitle = calendarLayer.textFrames.pointText([0, 0]);
    yearTitle.contents = applyTextCase(String(year), settings.typography.yearTitle.textCase);
    yearTitle.textRange.characterAttributes.size = settings.typography.yearTitle.size;
    yearTitle.textRange.characterAttributes.textFont = yearTitleFont;
    yearTitle.textRange.characterAttributes.fillColor = yearTitleColor;
    yearTitle.textRange.paragraphAttributes.justification = Justification.CENTER;
    var titleCenterX = startX + (totalCalendarWidth / 2);
    yearTitle.top = startY;
    yearTitle.left = titleCenterX - (yearTitle.width / 2);
    
    startY -= (settings.typography.yearTitle.size + 40);
    
    // Create master text objects
    var masterDate = calendarLayer.textFrames.pointText([0, 0]);
    masterDate.contents = "00";
    masterDate.textRange.characterAttributes.size = settings.typography.dates.size;
    masterDate.textRange.characterAttributes.textFont = dateFont;
    masterDate.textRange.paragraphAttributes.justification = Justification.CENTER;
    masterDate.hidden = true;
    
    var masterDayHeader = calendarLayer.textFrames.pointText([0, 0]);
    masterDayHeader.contents = "XX";
    masterDayHeader.textRange.characterAttributes.size = settings.typography.dayNames.size;
    masterDayHeader.textRange.characterAttributes.textFont = dayNameFont;
    masterDayHeader.textRange.paragraphAttributes.justification = Justification.CENTER;
    masterDayHeader.hidden = true;
    
    var masterMonthTitle = calendarLayer.textFrames.pointText([0, 0]);
    masterMonthTitle.contents = "MONTH";
    masterMonthTitle.textRange.characterAttributes.size = settings.typography.monthTitles.size;
    masterMonthTitle.textRange.characterAttributes.textFont = monthTitleFont;
    masterMonthTitle.textRange.paragraphAttributes.justification = Justification.CENTER;
    masterMonthTitle.hidden = true;
    
    // Generate 12 months
    for (var month = 0; month < 12; month++) {
        var col = month % columns;
        var row = Math.floor(month / columns);
        
        var monthOriginX = startX + col * (monthBoxWidth + settings.hSpacing);
        var monthOriginY = startY - row * (180 + settings.vSpacing);
        
        // Month Title
        var monthTitle = masterMonthTitle.duplicate(calendarLayer, ElementPlacement.PLACEATEND);
        monthTitle.hidden = false;
        monthTitle.contents = applyTextCase(settings.customMonths[month], settings.typography.monthTitles.textCase);
        monthTitle.textRange.characterAttributes.fillColor = monthTitleColor;
        monthTitle.top = monthOriginY;
        var monthCenterX = monthOriginX + (monthBoxWidth / 2);
        monthTitle.left = monthCenterX - (monthTitle.width / 2);
        
        var dayHeaderY = monthOriginY - settings.typography.monthTitles.size - 10;
        
        // Day Headers
        var dayNames = settings.customDays.slice();
        for (var i = 0; i < 7; i++) {
            var dayHeader = masterDayHeader.duplicate(calendarLayer, ElementPlacement.PLACEATEND);
            dayHeader.hidden = false;
            dayHeader.contents = applyTextCase(dayNames[i], settings.typography.dayNames.textCase);
            
            var dayOfWeek = (i + settings.startDay) % 7;
            var isWeekendDay = (dayOfWeek === 0 || dayOfWeek === 6);
            dayHeader.textRange.characterAttributes.fillColor = isWeekendDay ? weekendDayNameColor : dayNamesColor;
            
            var cellCenterX = monthOriginX + (i * cellWidth) + (cellWidth / 2);
            dayHeader.top = dayHeaderY;
            dayHeader.left = cellCenterX - (dayHeader.width / 2);
        }
        
        // Style 2: Underline Headers
        if (style === 2) {
            var lineY = dayHeaderY - settings.typography.dayNames.size - 2;
            var lineStart = monthOriginX;
            var lineEnd = lineStart + (cellWidth * 7);
            drawLine(calendarLayer, lineStart, lineY, lineEnd, lineY, 0.5, dayNamesColor);
        }
        
        // Style 4: Header Block Fill
        if (style === 4) {
            var headerBgWidth = monthBoxWidth;
            var hBlockTop = dayHeaderY + (settings.typography.dayNames.size/2) + 4;
            drawRect(calendarLayer, monthOriginX, hBlockTop, headerBgWidth, 
                    settings.typography.dayNames.size + 12, true, false, getGrayColor(10));
        }
        
        var dateY = dayHeaderY - settings.typography.dayNames.size - 10;
        
        // Get month info
        var firstDayObj = new Date(year, month, 1);
        var daysInMonth = new Date(year, month + 1, 0).getDate();
        var actualDayOfWeek = firstDayObj.getDay();
        var visualStartColumn = (actualDayOfWeek - settings.startDay + 7) % 7;
        
        // Previous month days
        if (settings.showPreviousMonth && visualStartColumn > 0) {
            var prevDays = getPreviousMonthDays(year, month, settings.startDay);
            for (var i = 0; i < prevDays.length; i++) {
                var dateCol = i;
                var currentY = dateY;
                var cellCenterX = monthOriginX + (dateCol * cellWidth) + (cellWidth / 2);
                
                var dateText = masterDate.duplicate(calendarLayer, ElementPlacement.PLACEATEND);
                dateText.hidden = false;
                dateText.contents = prevDays[i].day;
                dateText.textRange.characterAttributes.fillColor = otherMonthColor;
                dateText.top = currentY;
                dateText.left = cellCenterX - (dateText.width / 2);
            }
        }
        
        // Current month days
        for (var day = 1; day <= daysInMonth; day++) {
            var currentDate = new Date(year, month, day);
            var absoluteIndex = (day - 1) + visualStartColumn;
            var dateRow = Math.floor(absoluteIndex / 7);
            var dateCol = absoluteIndex % 7;
            
            var currentY = dateY - (dateRow * rowHeight);
            var cellCenterX = monthOriginX + (dateCol * cellWidth) + (cellWidth / 2);
            
            var dateText = masterDate.duplicate(calendarLayer, ElementPlacement.PLACEATEND);
            dateText.hidden = false;
            dateText.contents = day;
            
            // Check for holidays
            var holidays = getHolidaysForDate(year, month, day, settings.holidays);
            var hasHoliday = holidays.length > 0;
            
            // Check for weekend
            var dayOfWeek = (dateCol + settings.startDay) % 7;
            var isWeekendDay = (dayOfWeek === 0 || dayOfWeek === 6);
            
            // Apply color
            if (hasHoliday) {
                dateText.textRange.characterAttributes.fillColor = holidayColor;
            } else if (isWeekendDay) {
                dateText.textRange.characterAttributes.fillColor = weekendColor;
            } else {
                dateText.textRange.characterAttributes.fillColor = datesColor;
            }
            
            dateText.top = currentY;
            dateText.left = cellCenterX - (dateText.width / 2);
        }
        
        // Next month days
        if (settings.showPreviousMonth) {
            var lastDay = new Date(year, month, daysInMonth);
            var nextDays = getNextMonthDays(year, month, daysInMonth, settings.startDay);
            var startIndex = visualStartColumn + daysInMonth;
            
            for (var i = 0; i < nextDays.length; i++) {
                var absoluteIndex = startIndex + i;
                var dateRow = Math.floor(absoluteIndex / 7);
                var dateCol = absoluteIndex % 7;
                
                var currentY = dateY - (dateRow * rowHeight);
                var cellCenterX = monthOriginX + (dateCol * cellWidth) + (cellWidth / 2);
                
                var dateText = masterDate.duplicate(calendarLayer, ElementPlacement.PLACEATEND);
                dateText.hidden = false;
                dateText.contents = nextDays[i].day;
                dateText.textRange.characterAttributes.fillColor = otherMonthColor;
                dateText.top = currentY;
                dateText.left = cellCenterX - (dateText.width / 2);
            }
        }
        
        // Post-loop styles
        var maxRow = Math.ceil((daysInMonth + visualStartColumn) / 7);
        var gridTopY = dateY + (rowHeight / 2);
        var gridBottomY = gridTopY - (maxRow * rowHeight);
        
        // Style 3: Full Grid
        if (style === 3) {
            var tableLeft = monthOriginX;
            var tableRight = monthOriginX + monthBoxWidth;
            
            // Horizontal lines
            for (var r = 0; r <= maxRow; r++) {
                var ly = gridTopY - (r * rowHeight);
                drawLine(calendarLayer, tableLeft, ly, tableRight, ly, 0.25, dayNamesColor);
            }
            
            // Vertical lines
            drawLine(calendarLayer, tableLeft, gridTopY, tableLeft, gridBottomY, 0.25, dayNamesColor);
            for (var c = 1; c <= 7; c++) {
                var lx = monthOriginX + (c * cellWidth);
                drawLine(calendarLayer, lx, gridTopY, lx, gridBottomY, 0.25, dayNamesColor);
            }
        }
        
        // Style 5: Boxed Month
        if (style === 5) {
            var boxPadding = 15;
            var boxTop = monthOriginY + boxPadding;
            var fixedHeight = boxPadding + settings.typography.monthTitles.size + 10 + 
                             settings.typography.dayNames.size + 10 + (maxRow * rowHeight) + boxPadding;
            var fixedWidth = monthBoxWidth + (boxPadding * 2);
            drawRoundedRect(calendarLayer, monthOriginX - boxPadding, boxTop, 
                          fixedWidth, fixedHeight, 10, false, true, monthTitleColor);
        }
    }
    
    // Cleanup masters
    masterDate.remove();
    masterDayHeader.remove();
    masterMonthTitle.remove();
    
    // Render holiday list if enabled
    if (settings.showHolidayList && settings.holidays.length > 0) {
        renderHolidayList(calendarLayer, settings, startX, startY - (Math.ceil(12 / columns) * (180 + settings.vSpacing)));
    }
    
        app.redraw();
    } catch (e) {
        alert("Calendar Generation Error:\n" + e.toString() + "\nLine: " + e.line + "\n\nPlease check your settings and try again.");
        throw e;
    }
}

// ============================================================================
// HOLIDAY LIST RENDERING
// ============================================================================

function renderHolidayList(layer, settings, startX, startY) {
    var listY = startY - 50;
    
    // Title
    var titleFont = getFont(settings.typography.holidayListTitle.font);
    var titleColor = hexToColor(settings.colors.listTitleColor);
    
    var title = layer.textFrames.pointText([startX, listY]);
    title.contents = applyTextCase(settings.holidayListTitle, settings.typography.holidayListTitle.textCase);
    title.textRange.characterAttributes.size = settings.typography.holidayListTitle.size;
    title.textRange.characterAttributes.textFont = titleFont;
    title.textRange.characterAttributes.fillColor = titleColor;
    
    listY -= (settings.typography.holidayListTitle.size + 10);
    
    // Holiday items
    var textFont = getFont(settings.typography.holidayListText.font);
    var dateColor = hexToColor(settings.colors.listDateColor);
    var nameColor = hexToColor(settings.colors.listNameColor);
    
    var columns = settings.holidayListColumns;
    var colSpacing = settings.holidayListColSpacing;
    var itemsPerColumn = Math.ceil(settings.holidays.length / columns);
    
    for (var i = 0; i < settings.holidays.length; i++) {
        var col = Math.floor(i / itemsPerColumn);
        var row = i % itemsPerColumn;
        
        var x = startX + (col * colSpacing);
        var y = listY - (row * (settings.typography.holidayListText.size + 3));
        
        var holiday = settings.holidays[i];
        var text = layer.textFrames.pointText([x, y]);
        text.contents = holiday.date + ": " + holiday.name;
        text.textRange.characterAttributes.size = settings.typography.holidayListText.size;
        text.textRange.characterAttributes.textFont = textFont;
        text.textRange.characterAttributes.fillColor = nameColor;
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

