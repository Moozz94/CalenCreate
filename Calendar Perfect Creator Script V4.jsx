/*******************************************************************************
 *
 * Adobe Illustrator Script: Yearly Calendar Generator V4.6
 *
 * Description: Generates a 12-month calendar with customizable settings and 
 * 10 visual style variations.
 *
 * UPDATES IN V4.6:
 * - CRITICAL FIX: Applied strict (Center - Width/2) alignment to ALL text elements.
 * - FIXED: Text no longer shifts right when spacing increases.
 * - FIXED: Vertical alignment of Checkerboard/Boxes to center around text height.
 * - UPDATED: Month Title now snaps to the true center of the variable table width.
 *
 ******************************************************************************/

#target illustrator

// The name used for the temporary preview layer.
var PREVIEW_LAYER_NAME = "### CALENDAR PREVIEW ###";

// --- Language Data Configuration ---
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

// --- Color Helpers ---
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

// Main function to run the script
function main() {
    if (app.documents.length === 0) {
        alert("Error: Please open a document before running this script.");
        return;
    }
    showSettingsDialog();
}

/**
 * Creates and shows the main settings dialog window.
 */
function showSettingsDialog() {
    var doc = app.activeDocument;

    // --- Default Settings ---
    var settings = {
        year: 2026,
        language: "English",
        startDay: 0, 
        fontName: "MyriadPro-Regular",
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

    // --- Dialog Creation ---
    var dialog = new Window("dialog", "Calendar Generator V4.6");
    dialog.orientation = "column";
    dialog.alignChildren = ["fill", "top"];
    dialog.spacing = 10;
    dialog.margins = 15;

    // --- Tabs ---
    var tabGroup = dialog.add("tabbedpanel");
    tabGroup.alignChildren = ["fill", "fill"];
    tabGroup.preferredSize = [400, 350]; 

    // === TAB 1: SETTINGS ===
    var settingsTab = tabGroup.add("tab", undefined, "Settings");
    settingsTab.orientation = "column";
    settingsTab.alignChildren = ["fill", "top"];
    settingsTab.spacing = 10;
    settingsTab.margins = 10;

    // --- General Settings Panel ---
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
    langDropdown.selection = 0; 

    var spacer = langRow.add("statictext", undefined, "");
    spacer.preferredSize.width = 15; 
    
    langRow.add("statictext", undefined, "Start Day:");
    var startDayDropdown = langRow.add("dropdownlist", undefined, ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]);
    startDayDropdown.selection = 0; 

    // --- Layout Panel ---
    var layoutPanel = settingsTab.add("panel", undefined, "Layout Dimensions");
    layoutPanel.orientation = "column";
    layoutPanel.alignChildren = ["left", "top"];
    layoutPanel.spacing = 10;
    layoutPanel.margins = [15, 15, 15, 10];

    var monthsPerRowGroup = layoutPanel.add("group");
    monthsPerRowGroup.orientation = "row";
    monthsPerRowGroup.add("statictext", undefined, "Months Per Row:").size = [110, 20];
    var monthsPerRowInput = monthsPerRowGroup.add("edittext", undefined, settings.monthsPerRow);
    monthsPerRowInput.characters = 5;

    var monthSpacingGroup = layoutPanel.add("group");
    monthSpacingGroup.orientation = "row";
    monthSpacingGroup.alignChildren = ["left", "center"];
    monthSpacingGroup.add("statictext", undefined, "Month Spacing:").size = [110, 20];
    monthSpacingGroup.add("statictext", undefined, "V");
    var vSpacingInput = monthSpacingGroup.add("edittext", undefined, settings.vSpacing);
    vSpacingInput.characters = 4;
    monthSpacingGroup.add("statictext", undefined, "H");
    var hSpacingInput = monthSpacingGroup.add("edittext", undefined, settings.hSpacing);
    hSpacingInput.characters = 4;
    
    var dateRowSpacingGroup = layoutPanel.add("group");
    dateRowSpacingGroup.orientation = "row";
    dateRowSpacingGroup.alignChildren = ["left", "center"];
    dateRowSpacingGroup.add("statictext", undefined, "Date Spacing:").size = [110, 20];
    
    dateRowSpacingGroup.add("statictext", undefined, "Row");
    var dateRowSpacingInput = dateRowSpacingGroup.add("edittext", undefined, settings.dateRowSpacing);
    dateRowSpacingInput.characters = 4;

    dateRowSpacingGroup.add("statictext", undefined, "Col");
    var dateColSpacingInput = dateRowSpacingGroup.add("edittext", undefined, settings.dateColSpacing);
    dateColSpacingInput.characters = 4;

    // --- Typography Panel ---
    var typographyPanel = settingsTab.add("panel", undefined, "Typography");
    typographyPanel.orientation = "column";
    typographyPanel.alignChildren = ["left", "top"];
    typographyPanel.spacing = 10;
    typographyPanel.margins = [15, 15, 15, 10];

    var fontGroup = typographyPanel.add("group");
    fontGroup.orientation = "row";
    fontGroup.add("statictext", undefined, "Font Name:").size = [110, 20];
    var fontDropdown = fontGroup.add("dropdownlist", undefined, ["MyriadPro-Regular", "Arial", "Times New Roman", "Verdana", "Helvetica"]);
    fontDropdown.selection = 0;

    var fontSizeGroup = typographyPanel.add("group");
    fontSizeGroup.orientation = "row";
    fontSizeGroup.alignChildren = ["left", "center"];
    fontSizeGroup.add("statictext", undefined, "Font Size (pt):").size = [110, 20];
    
    fontSizeGroup.add("statictext", undefined, "Title");
    var monthSizeInput = fontSizeGroup.add("edittext", undefined, settings.monthTitleSize);
    monthSizeInput.characters = 3;
    
    fontSizeGroup.add("statictext", undefined, "Days");
    var dayHeaderSizeInput = fontSizeGroup.add("edittext", undefined, settings.dayHeaderSize);
    dayHeaderSizeInput.characters = 3;
    
    fontSizeGroup.add("statictext", undefined, "Nums");
    var dateSizeInput = fontSizeGroup.add("edittext", undefined, settings.dateSize);
    dateSizeInput.characters = 3;

    // === TAB 2: DESIGN STYLES ===
    var stylesTab = tabGroup.add("tab", undefined, "Design Styles");
    stylesTab.orientation = "column";
    stylesTab.alignChildren = ["fill", "top"];
    stylesTab.spacing = 10;
    stylesTab.margins = 10;

    var stylePanel = stylesTab.add("panel", undefined, "Choose Layout Variation");
    stylePanel.orientation = "column";
    stylePanel.alignChildren = ["left", "top"];
    stylePanel.spacing = 8;
    stylePanel.margins = 15;

    var styleRadios = [];
    var styleNames = [
        "1. Classic (Text Only)",
        "2. Underline Headers",
        "3. Week Separator (Line)",
        "4. Horizontal Lines (Notebook)",
        "5. Full Grid (Table)",
        "6. Header Block (Filled)",
        "7. Boxed Month (Rounded)",
        "8. Bubble Dates (Circles)",
        "9. Circle Outlines (Minimal)",
        "10. Checkerboard Fill"
    ];

    for (var i = 0; i < styleNames.length; i++) {
        var rb = stylePanel.add("radiobutton", undefined, styleNames[i]);
        if (i === 0) rb.value = true;
        styleRadios.push(rb);
        rb.onClick = function() { updatePreview(); };
    }

    var bottomGroup = dialog.add("group");
    bottomGroup.orientation = "row";
    bottomGroup.alignment = ["fill", "bottom"];
    var createButton = bottomGroup.add("button", undefined, "Create", { name: "ok" });
    var cancelButton = bottomGroup.add("button", undefined, "Cancel");
    bottomGroup.add("statictext", undefined, "", { name: "spacer" }).alignment = 'fill'; 
    var previewCheckbox = bottomGroup.add("checkbox", undefined, "Live Preview");
    previewCheckbox.value = true;
    
    var aboutButton = bottomGroup.add("button", undefined, "About");
    aboutButton.alignment = ["right", "center"];
    aboutButton.onClick = function() { showAboutDialog(); };
    
    // --- Event Listeners ---
    var allInputs = [yearInput, monthSizeInput, dayHeaderSizeInput, dateSizeInput, monthsPerRowInput, vSpacingInput, hSpacingInput, dateRowSpacingInput, dateColSpacingInput];
    
    function attachUpdate(control) {
        control.onChange = updatePreview;
    }

    for(var i=0; i<allInputs.length; i++) attachUpdate(allInputs[i]);
    
    fontDropdown.onChange = updatePreview;
    langDropdown.onChange = updatePreview;
    startDayDropdown.onChange = updatePreview;
    showWeeksCheckbox.onClick = updatePreview;
    
    previewCheckbox.onClick = function() {
        if (this.value) {
            updatePreview();
        } else {
            removePreviewLayer();
        }
    };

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
            startDay: startDayDropdown.selection.index,
            fontName: fontDropdown.selection ? fontDropdown.selection.text : "MyriadPro-Regular",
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

    function updatePreview() {
        if (!previewCheckbox.value) return;
        removePreviewLayer();
        var currentSettings = getSettingsFromUI();
        
        var numbersAreValid = !isNaN(currentSettings.year) && !isNaN(currentSettings.monthsPerRow);
        if (!numbersAreValid) return;

        createYearCalendar(doc, currentSettings, true);
    }

    createButton.onClick = function() {
        removePreviewLayer();
        var currentSettings = getSettingsFromUI();
        if (isNaN(currentSettings.year)) {
            alert("Please enter a valid year.");
            return;
        }
        createYearCalendar(doc, currentSettings, false);
        dialog.close();
    };

    cancelButton.onClick = function() {
        removePreviewLayer();
        dialog.close();
    };

    dialog.onClose = function() {
        removePreviewLayer();
    };

    dialog.onShow = updatePreview;
    dialog.center();
    dialog.show();
}

/**
 * HELPERS
 */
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

function showAboutDialog() {
    var win = new Window("dialog", "About");
    win.orientation = "column";
    win.alignChildren = ["fill", "top"];
    win.spacing = 10;
    win.margins = 20;

    var headerText = "THANK YOU FOR DOWNLOADING!\n\n" +
        "Script: Calendar Perfect Creator V4.6\n" +
        "Created by: Design Shortcuts\n\n" +
        "--------------------------------------------";
    win.add("statictext", undefined, headerText, {multiline: true});

    var closeBtn = win.add("button", undefined, "Close");
    closeBtn.onClick = function() { win.close(); }
    win.center();
    win.show();
}

function removePreviewLayer() {
    try {
        var layer = app.activeDocument.layers.getByName(PREVIEW_LAYER_NAME);
        layer.remove();
        app.redraw();
    } catch (e) {}
}

function getWeekNumber(d) {
    d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
    var yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    var weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    return weekNo;
}

/**
 * CORE GENERATION FUNCTION
 */
function createYearCalendar(doc, settings, isPreview) {
    var year = settings.year;
    var monthsPerRow = settings.monthsPerRow;
    if (monthsPerRow < 1) { monthsPerRow = 1; }
    
    var activeArtboardIndex = doc.artboards.getActiveArtboardIndex();
    var activeArtboard = doc.artboards[activeArtboardIndex];
    var abBounds = activeArtboard.artboardRect; 
    
    var startX = abBounds[0] + 72;
    var startY = abBounds[1] - 72;

    var cellWidth = settings.dateColSpacing;
    var rowHeight = settings.dateRowSpacing;
    
    // Style settings
    var style = settings.designStyle;
    var blackColor = getBlackColor();
    var grayColor = getGrayColor(40);
    var lightGrayColor = getGrayColor(10);
    
    var langData = LANGUAGES[settings.language];
    var monthNames = langData.months;
    var rawDayNames = langData.days;
    var start = settings.startDay;
    var dayHeaderNames = rawDayNames.slice(start).concat(rawDayNames.slice(0, start));

    var calendarFont;
    try {
        calendarFont = app.textFonts.getByName(settings.fontName);
    } catch (e) {
        if (!isPreview) alert("Warning: Font '" + settings.fontName + "' not found. Using default.");
        calendarFont = app.textFonts[0];
    }

    var calendarLayer = doc.layers.add();
    calendarLayer.name = isPreview ? PREVIEW_LAYER_NAME : (year + " Calendar - Style " + style);
    
    // --- MASTERS ---
    var masterDate = calendarLayer.textFrames.pointText([0, 0]);
    masterDate.contents = "00";
    masterDate.textRange.characterAttributes.size = settings.dateSize;
    masterDate.textRange.characterAttributes.textFont = calendarFont;
    masterDate.textRange.paragraphAttributes.justification = Justification.CENTER; 
    masterDate.hidden = true; 
    
    var masterDayHeader = calendarLayer.textFrames.pointText([0, 0]);
    masterDayHeader.contents = "XX";
    masterDayHeader.textRange.characterAttributes.size = settings.dayHeaderSize;
    masterDayHeader.textRange.characterAttributes.textFont = calendarFont;
    masterDayHeader.textRange.paragraphAttributes.justification = Justification.CENTER;
    masterDayHeader.hidden = true;

    var masterMonthTitle = calendarLayer.textFrames.pointText([0, 0]);
    masterMonthTitle.contents = "MONTH";
    masterMonthTitle.textRange.characterAttributes.size = settings.monthTitleSize;
    masterMonthTitle.textRange.characterAttributes.textFont = calendarFont;
    masterMonthTitle.textRange.paragraphAttributes.justification = Justification.CENTER;
    masterMonthTitle.hidden = true;

    // Width calc
    var weekColWidth = settings.showWeeks ? 40 : 0;
    var MAIN_TITLE_SIZE = 48;
    // Calculate full fixed box width using current Spacing
    var monthBoxWidth = (cellWidth * 7) + weekColWidth; 
    
    var totalCalendarWidth = (monthsPerRow * monthBoxWidth) + ((monthsPerRow - 1) * settings.hSpacing);
    
    // Main Title
    var title = calendarLayer.textFrames.pointText([0, 0]);
    title.contents = year;
    title.textRange.characterAttributes.size = MAIN_TITLE_SIZE;
    title.textRange.characterAttributes.textFont = calendarFont;
    title.textRange.paragraphAttributes.justification = Justification.CENTER;
    var titleCenterX = startX + (totalCalendarWidth / 2);
    title.top = startY;
    // ALIGNMENT FIX: Center - Width/2
    title.left = titleCenterX - (title.width / 2);
    startY -= (MAIN_TITLE_SIZE + 30);

    for (var month = 0; month < 12; month++) {
        var col = month % monthsPerRow;
        var row = Math.floor(month / monthsPerRow);
        
        // Month Block Origins
        var monthOriginX = startX + col * (monthBoxWidth + settings.hSpacing);
        // Style 7 needs more vertical space for the boxes
        var monthVerticalStep = (style === 7) ? (180 + settings.vSpacing) : (160 + settings.vSpacing);
        var monthOriginY = startY - row * monthVerticalStep; 

        // 1. Month Title
        var monthTitle = masterMonthTitle.duplicate(calendarLayer, ElementPlacement.PLACEATEND);
        monthTitle.hidden = false;
        monthTitle.contents = monthNames[month].toUpperCase();
        monthTitle.top = monthOriginY;
        // ALIGNMENT FIX: Dynamic Center based on current monthBoxWidth
        var monthCenterRelative = monthOriginX + (monthBoxWidth / 2);
        monthTitle.left = monthCenterRelative - (monthTitle.width / 2);

        var dayHeaderY = monthOriginY - settings.monthTitleSize - 10;
        
        // STYLE 7: Background Box
        if (style === 7) {
            var boxPadding = 15;
            var boxTop = monthOriginY + boxPadding; 
            var fixedHeight = boxPadding + settings.monthTitleSize + 10 + settings.dayHeaderSize + 10 + (6 * rowHeight) + boxPadding;
            var fixedWidth = monthBoxWidth + (boxPadding * 2);
            // Center the box relative to the monthOriginX
            drawRoundedRect(calendarLayer, monthOriginX - boxPadding, boxTop, fixedWidth, fixedHeight, 10, false, true, blackColor);
        }

        // 2. Headers
        if (settings.showWeeks) {
            var weekHeader = masterDayHeader.duplicate(calendarLayer, ElementPlacement.PLACEATEND);
            weekHeader.hidden = false;
            weekHeader.contents = "Wk"; 
            weekHeader.top = dayHeaderY;
            var weekCenter = monthOriginX + (weekColWidth/2);
            weekHeader.left = weekCenter - (weekHeader.width / 2);
        }

        for (var i = 0; i < dayHeaderNames.length; i++) {
            var dayHeader = masterDayHeader.duplicate(calendarLayer, ElementPlacement.PLACEATEND);
            dayHeader.hidden = false;
            dayHeader.contents = dayHeaderNames[i];
            
            var cellCenterX = monthOriginX + weekColWidth + (i * cellWidth) + (cellWidth/2);
            dayHeader.top = dayHeaderY;
            // ALIGNMENT FIX: Strict Center
            dayHeader.left = cellCenterX - (dayHeader.width / 2);
        }
        
        // STYLE 2: Underline Headers
        if (style === 2) {
            var lineY = dayHeaderY - settings.dayHeaderSize - 2;
            var lineStart = monthOriginX + weekColWidth;
            var lineEnd = lineStart + (cellWidth * 7);
            drawLine(calendarLayer, lineStart, lineY, lineEnd, lineY, 0.5, blackColor);
        }

        var dateY = dayHeaderY - settings.dayHeaderSize - 8;
        var firstDayObj = new Date(year, month, 1);
        var daysInMonth = new Date(year, month + 1, 0).getDate();
        var actualDayOfWeek = firstDayObj.getDay();
        var visualStartColumn = (actualDayOfWeek - settings.startDay + 7) % 7;
        
        var lastDrawnRow = -1;
        var maxRowIndex = 0;

        // 3. Days Loop
        for (var day = 1; day <= daysInMonth; day++) {
            var currentDate = new Date(year, month, day);
            var absoluteIndex = (day - 1) + visualStartColumn;
            var dateRow = Math.floor(absoluteIndex / 7);
            var dateCol = absoluteIndex % 7;
            maxRowIndex = Math.max(maxRowIndex, dateRow);

            var currentY = dateY - (dateRow * rowHeight);
            var cellCenterX = monthOriginX + weekColWidth + (dateCol * cellWidth) + (cellWidth/2);

            // Week Numbers
            if (settings.showWeeks && dateRow !== lastDrawnRow) {
                 var calcDate = new Date(currentDate);
                 if (settings.startDay === 0) calcDate.setDate(calcDate.getDate() + 1);
                 var weekNumber = getWeekNumber(calcDate);
                 
                 var weekText = masterDate.duplicate(calendarLayer, ElementPlacement.PLACEATEND);
                 weekText.hidden = false;
                 weekText.contents = weekNumber;
                 weekText.top = currentY;
                 
                 var wCenter = monthOriginX + (weekColWidth/2);
                 weekText.left = wCenter - (weekText.width / 2);
                 
                 lastDrawnRow = dateRow;
            }

            // Date Text
            var dateText = masterDate.duplicate(calendarLayer, ElementPlacement.PLACEATEND);
            dateText.hidden = false;
            dateText.contents = day; 
            dateText.top = currentY;
            // ALIGNMENT FIX: Strict Center
            dateText.left = cellCenterX - (dateText.width / 2);

            // --- Background Styles ---

            // STYLE 8: Bubble Dates
            if (style === 8) {
                drawEllipse(calendarLayer, cellCenterX, currentY - (settings.dateSize/3), (settings.dateSize * 0.9), false, true, blackColor);
            }
            
            // STYLE 9: Circle Outlines (NEW: Replaces Diamonds)
            if (style === 9) {
                drawEllipse(calendarLayer, cellCenterX, currentY - (settings.dateSize/3), (settings.dateSize * 0.9), false, true, blackColor);
            }
            
            // STYLE 10: Checkerboard
            if (style === 10) {
                if ((dateRow + dateCol) % 2 === 0) {
                    var boxW = cellWidth;
                    var boxH = rowHeight;
                    
                    // Geometric Left
                    var gridLeft = monthOriginX + weekColWidth + (dateCol * cellWidth);
                    
                    // VERTICAL ALIGNMENT FIX: 
                    // Calculate box top so it centers the text vertically.
                    // Illustrator Y+ is Up. 
                    // BoxTop = CurrentY (Text Top) + Half Row - Half TextHeight (Approx)
                    // Simplified: Lift the box slightly above text top to center it.
                    var boxTop = currentY + (rowHeight - settings.dateSize)/2;
                    
                    drawRect(calendarLayer, gridLeft, boxTop, boxW, boxH, true, false, lightGrayColor);
                }
            }
        }

        // --- Post-Loop Styles ---

        // STYLE 6: Header Block Fill
        if (style === 6) {
            var headerBgWidth = monthBoxWidth;
            // Center vertically behind header text
            var hBlockTop = dayHeaderY + (settings.dayHeaderSize/2) + 4;
            drawRect(calendarLayer, monthOriginX, hBlockTop, headerBgWidth, settings.dayHeaderSize + 12, true, false, lightGrayColor);
        }

        var rowsToDraw = (style === 4 || style === 5) ? 5 : maxRowIndex; 
        var totalGridHeight = (rowsToDraw + 1) * rowHeight;
        var gridTopY = dateY + (rowHeight/2); 
        var gridBottomY = gridTopY - ((rowsToDraw + 1) * rowHeight);

        // STYLE 3: Week Separator
        if (style === 3 && settings.showWeeks) {
            var sepX = monthOriginX + weekColWidth; 
            drawLine(calendarLayer, sepX, dayHeaderY + 10, sepX, gridBottomY, 0.5, blackColor);
        }

        // STYLE 4 & 5: Horizontal Lines
        if (style === 4 || style === 5) {
             var tableLeft = monthOriginX;
             var tableRight = monthOriginX + monthBoxWidth;
             // Align horizontal grid lines to match Checkerboard (Style 10) logic
             // Top Line = Above the first row text
             var startGridY = dateY + (rowHeight - settings.dateSize)/2;
             
             for (var r = 0; r <= rowsToDraw + 1; r++) {
                 var ly = startGridY - (r * rowHeight);
                 var lw = (style === 5) ? 0.25 : 0.25;
                 drawLine(calendarLayer, tableLeft, ly, tableRight, ly, lw, (style === 4 ? grayColor : blackColor));
             }
        }

        // STYLE 5: Vertical Lines (Full Grid)
        if (style === 5) {
            var tableTop = dateY + (rowHeight - settings.dateSize)/2;
            var tableBot = tableTop - ((rowsToDraw + 1) * rowHeight);
            
            // Left Line
            drawLine(calendarLayer, monthOriginX, tableTop, monthOriginX, tableBot, 0.25, blackColor);
            
            // Week col separator
            if (settings.showWeeks) {
                var wx = monthOriginX + weekColWidth;
                drawLine(calendarLayer, wx, tableTop, wx, tableBot, 0.25, blackColor);
            }
            
            // Day separators
            var startDaysX = monthOriginX + weekColWidth;
            for (var c = 1; c <= 7; c++) {
                var lx = startDaysX + (c * cellWidth);
                drawLine(calendarLayer, lx, tableTop, lx, tableBot, 0.25, blackColor);
            }
        }
    }
    
    // Cleanup
    masterDate.remove();
    masterDayHeader.remove();
    masterMonthTitle.remove();
    
    app.redraw();
}

// Run the script
main();