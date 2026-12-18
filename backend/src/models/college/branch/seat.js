'use strict';

module.exports = (sequelize, DataTypes) => {
    const CollegeBranchSeat = sequelize.define('CollegeBranchSeat', {
        branch_seat_id: {
            type: DataTypes.BIGINT,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        college_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        branch_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        is_aicte_approved: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 1
        },
        intake_2026_27: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        management_seats_gujcet: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        management_seats_jee: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        management_seats_nri: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        gujcet_tfws: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        government_seats_gujcet_total: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        govt_bifurcation_sc: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        govt_bifurcation_sc_ph: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        govt_bifurcation_ews: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        govt_bifurcation_ews_ph: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        govt_bifurcation_st: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        govt_bifurcation_st_ph: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        govt_bifurcation_sebc: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        govt_bifurcation_sebc_ph: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        govt_bifurcation_ds: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        govt_bifurcation_open: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        govt_bifurcation_open_ph: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        nba_validity_date: {
            type: DataTypes.DATEONLY,
            allowNull: true
        }
    }, {
        tableName: 'college_branch_seat',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    CollegeBranchSeat.associate = models => {
        CollegeBranchSeat.belongsTo(models.College, {
            foreignKey: 'college_id',
            as: 'college'
        });
        CollegeBranchSeat.belongsTo(models.CollegeCourseBranch, {
            foreignKey: 'branch_id',
            as: 'branch'
        });
    };

    return CollegeBranchSeat;
};
